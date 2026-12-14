-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — migration 0003: ADMIN SECURITY FOUNDATION (Phase 02A)
--
-- Creates the staff/role/audit foundation, the server-side authorization
-- helpers, and hardens the permissive Phase 01 policies identified in the
-- repository baseline (docs/phase-02/01-repository-baseline.md §4).
--
-- Locked decisions honoured here:
--   * Hybrid inventory: supplier availability never touches physical stock
--     (no client write path to inventory_balances is granted).
--   * Admin-controlled pricing: no client write path to product prices,
--     supplier price history or orders beyond pre-confirmation states.
--   * No payment processing: clients can never insert or update an order in
--     a commercial state (confirmed/paid/shipped/delivered).
--   * Append-only audit trail.
--
-- This migration does NOT modify 0001 or 0002 and does not delete or update
-- any existing catalogue row.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";

-- ── 1. Staff, roles, permissions, audit ──────────────────────────────────────

create table if not exists staff_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) > 0),
  email text not null check (position('@' in email) > 0),
  phone text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists staff_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
    check (name in (
      'SUPER_ADMIN','ADMIN','INVENTORY_MANAGER','ORDER_MANAGER','BUYER_MANAGER',
      'PROCUREMENT_MANAGER','FULFILMENT_MANAGER','FINANCE_VIEWER','AUDITOR'
    )),
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists staff_role_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_profile_id uuid not null references staff_profiles(id) on delete cascade,
  role_id uuid not null references staff_roles(id) on delete cascade,
  assigned_by uuid references staff_profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  unique (staff_profile_id, role_id)
);

create table if not exists role_permissions (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references staff_roles(id) on delete cascade,
  permission_key text not null check (length(trim(permission_key)) > 0),
  created_at timestamptz not null default now(),
  unique (role_id, permission_key)
);

-- Append-only administrative audit trail.
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_state jsonb,
  after_state jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- ── 2. Indexes (auth lookup, role lookup, audit actor/entity/time) ──────────

create index if not exists staff_profiles_auth_user_idx
  on staff_profiles(auth_user_id);
create index if not exists staff_profiles_active_idx
  on staff_profiles(is_active) where is_active = true;
create index if not exists staff_role_assignments_profile_idx
  on staff_role_assignments(staff_profile_id);
create index if not exists staff_role_assignments_role_idx
  on staff_role_assignments(role_id);
create index if not exists role_permissions_role_idx
  on role_permissions(role_id);
create index if not exists audit_logs_actor_idx
  on audit_logs(actor_user_id);
create index if not exists audit_logs_entity_idx
  on audit_logs(entity_type, entity_id);
create index if not exists audit_logs_created_idx
  on audit_logs(created_at desc);

-- ── 3. SECURITY DEFINER authorization helpers ───────────────────────────────
-- WHY SECURITY DEFINER: RLS policies on the staff tables must evaluate a
-- user's staff status without re-entering RLS on those same tables (a policy
-- → table → policy loop would either recurse infinitely or deny everyone).
-- These functions run as the migration owner with a fixed search_path, read
-- only the staff tables, and take no arguments that could be abused for
-- escalation. EXECUTE is revoked from PUBLIC and anon; only authenticated
-- (and the service role) can call them.

create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from staff_profiles
    where auth_user_id = auth.uid()
      and is_active = true
  );
$$;

revoke all on function public.is_active_staff() from public, anon;
grant execute on function public.is_active_staff() to authenticated, service_role;

create or replace function public.has_staff_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from staff_role_assignments ra
    join staff_profiles sp on sp.id = ra.staff_profile_id
    join role_permissions rp on rp.role_id = ra.role_id
    where sp.auth_user_id = auth.uid()
      and sp.is_active = true
      and rp.permission_key = p_permission
  );
$$;

revoke all on function public.has_staff_permission(text) from public, anon;
grant execute on function public.has_staff_permission(text) to authenticated, service_role;

-- Read-only helper so a signed-in staff member can load their own permission
-- set in one query (used by the application layer). SECURITY DEFINER for the
-- same non-recursive reason as above.
create or replace function public.staff_permission_keys()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select rp.permission_key
  from staff_role_assignments ra
  join staff_profiles sp on sp.id = ra.staff_profile_id
  join role_permissions rp on rp.role_id = ra.role_id
  where sp.auth_user_id = auth.uid()
    and sp.is_active = true
  order by rp.permission_key;
$$;

revoke all on function public.staff_permission_keys() from public, anon;
grant execute on function public.staff_permission_keys() to authenticated, service_role;

-- ── 4. Role catalogue + permission matrix (mirrors src/lib/admin/permissions.ts)
-- A unit test asserts TS ↔ SQL parity.

insert into staff_roles (name, description) values
  ('SUPER_ADMIN', 'Full administration, including staff management'),
  ('ADMIN', 'General administration subject to restricted actions'),
  ('INVENTORY_MANAGER', 'Inventory operations on Pluck-owned stock'),
  ('ORDER_MANAGER', 'Order operations'),
  ('BUYER_MANAGER', 'Buyer verification and buyer records'),
  ('PROCUREMENT_MANAGER', 'Supplier and procurement operations'),
  ('FULFILMENT_MANAGER', 'Fulfilment operations'),
  ('FINANCE_VIEWER', 'Read-only commercial reporting'),
  ('AUDITOR', 'Read-only audit access')
on conflict (name) do nothing;

insert into role_permissions (role_id, permission_key)
select r.id, v.permission_key
from staff_roles r
join (values
  -- SUPER_ADMIN: everything
  ('SUPER_ADMIN','admin.settings'),
  ('SUPER_ADMIN','products.read'), ('SUPER_ADMIN','products.write'),
  ('SUPER_ADMIN','suppliers.read'), ('SUPER_ADMIN','suppliers.write'),
  ('SUPER_ADMIN','inventory.read'), ('SUPER_ADMIN','inventory.write'),
  ('SUPER_ADMIN','orders.read'), ('SUPER_ADMIN','orders.write'),
  ('SUPER_ADMIN','buyers.read'), ('SUPER_ADMIN','buyers.verify'),
  ('SUPER_ADMIN','pricing.read'), ('SUPER_ADMIN','pricing.approve'),
  ('SUPER_ADMIN','reports.read'),
  ('SUPER_ADMIN','audit.read'),
  ('SUPER_ADMIN','staff.read'), ('SUPER_ADMIN','staff.manage'),
  -- ADMIN: everything except staff.manage (restricted action)
  ('ADMIN','admin.settings'),
  ('ADMIN','products.read'), ('ADMIN','products.write'),
  ('ADMIN','suppliers.read'), ('ADMIN','suppliers.write'),
  ('ADMIN','inventory.read'), ('ADMIN','inventory.write'),
  ('ADMIN','orders.read'), ('ADMIN','orders.write'),
  ('ADMIN','buyers.read'), ('ADMIN','buyers.verify'),
  ('ADMIN','pricing.read'), ('ADMIN','pricing.approve'),
  ('ADMIN','reports.read'),
  ('ADMIN','audit.read'),
  ('ADMIN','staff.read'),
  -- INVENTORY_MANAGER
  ('INVENTORY_MANAGER','products.read'),
  ('INVENTORY_MANAGER','inventory.read'), ('INVENTORY_MANAGER','inventory.write'),
  ('INVENTORY_MANAGER','reports.read'),
  -- ORDER_MANAGER
  ('ORDER_MANAGER','products.read'),
  ('ORDER_MANAGER','orders.read'), ('ORDER_MANAGER','orders.write'),
  ('ORDER_MANAGER','reports.read'),
  -- BUYER_MANAGER
  ('BUYER_MANAGER','products.read'),
  ('BUYER_MANAGER','buyers.read'), ('BUYER_MANAGER','buyers.verify'),
  ('BUYER_MANAGER','orders.read'),
  ('BUYER_MANAGER','reports.read'),
  -- PROCUREMENT_MANAGER
  ('PROCUREMENT_MANAGER','products.read'),
  ('PROCUREMENT_MANAGER','suppliers.read'), ('PROCUREMENT_MANAGER','suppliers.write'),
  ('PROCUREMENT_MANAGER','inventory.read'),
  ('PROCUREMENT_MANAGER','reports.read'),
  -- FULFILMENT_MANAGER
  ('FULFILMENT_MANAGER','products.read'),
  ('FULFILMENT_MANAGER','orders.read'), ('FULFILMENT_MANAGER','orders.write'),
  ('FULFILMENT_MANAGER','inventory.read'),
  ('FULFILMENT_MANAGER','reports.read'),
  -- FINANCE_VIEWER: read-only commercial reporting (no pricing.approve)
  ('FINANCE_VIEWER','products.read'),
  ('FINANCE_VIEWER','pricing.read'),
  ('FINANCE_VIEWER','orders.read'),
  ('FINANCE_VIEWER','reports.read'),
  -- AUDITOR: read-only (no *.write, no staff.manage)
  ('AUDITOR','products.read'),
  ('AUDITOR','suppliers.read'),
  ('AUDITOR','inventory.read'),
  ('AUDITOR','orders.read'),
  ('AUDITOR','buyers.read'),
  ('AUDITOR','pricing.read'),
  ('AUDITOR','reports.read'),
  ('AUDITOR','audit.read'),
  ('AUDITOR','staff.read')
) as v(role_name, permission_key) on v.role_name = r.name
on conflict (role_id, permission_key) do nothing;

-- ── 5. RLS: new administrative tables ───────────────────────────────────────

alter table staff_profiles enable row level security;
alter table staff_roles enable row level security;
alter table staff_role_assignments enable row level security;
alter table role_permissions enable row level security;
alter table audit_logs enable row level security;

-- Staff may read their own profile; staff.read holders may read the roster.
-- NO insert/update/delete policies exist for any client role: staff rows are
-- managed exclusively through the service role (trusted server processes).
-- Self-escalation is therefore impossible from the client side.
drop policy if exists staff_profiles_self_read on staff_profiles;
create policy staff_profiles_self_read on staff_profiles
  for select using (auth_user_id = auth.uid());

drop policy if exists staff_profiles_admin_read on staff_profiles;
create policy staff_profiles_admin_read on staff_profiles
  for select using (public.has_staff_permission('staff.read'));

-- Role catalogue readable by active staff (needed for role display).
drop policy if exists staff_roles_active_read on staff_roles;
create policy staff_roles_active_read on staff_roles
  for select using (public.is_active_staff());

-- Assignments: own rows, or all rows for staff.read holders. No client writes.
drop policy if exists staff_assignments_self_read on staff_role_assignments;
create policy staff_assignments_self_read on staff_role_assignments
  for select using (
    staff_profile_id in (select id from staff_profiles where auth_user_id = auth.uid())
  );

drop policy if exists staff_assignments_admin_read on staff_role_assignments;
create policy staff_assignments_admin_read on staff_role_assignments
  for select using (public.has_staff_permission('staff.read'));

-- Permission matrix readable by active staff (display/UX only — enforcement
-- happens server-side in the application and in these policies).
drop policy if exists role_permissions_active_read on role_permissions;
create policy role_permissions_active_read on role_permissions
  for select using (public.is_active_staff());

-- Audit logs: RLS enabled with NO client policies at all — neither anon nor
-- authenticated can read or write audit rows. Only the service role (which
-- bypasses RLS) writes audit entries from trusted server code.
-- Defence in depth: make the table append-only for every role, including
-- service role (corrections are new entries, never edits).
create or replace function public.audit_logs_append_only()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only; modifications are not permitted';
end;
$$;

drop trigger if exists audit_logs_append_only on audit_logs;
create trigger audit_logs_append_only
  before update or delete on audit_logs
  for each row execute function public.audit_logs_append_only();

-- Belt and braces: revoke write grants on administrative tables from client
-- roles even before RLS is evaluated (service role is unaffected).
revoke insert, update, delete on staff_profiles from anon, authenticated;
revoke insert, update, delete on staff_roles from anon, authenticated;
revoke insert, update, delete on staff_role_assignments from anon, authenticated;
revoke insert, update, delete on role_permissions from anon, authenticated;
revoke insert, update, delete on audit_logs from anon, authenticated;

-- ── 6. Hardening Phase 01 policies (baseline weaknesses W1–W7) ──────────────
-- Public catalogue behaviour is preserved for published/awaiting-verification
-- products; only draft rows and internal datasets are withdrawn from the
-- public role. Storefront queries were audited first: the repository and API
-- routes only read `products` (public), insert orders/quotes/requests (kept),
-- and never query product_identifiers, inventory_balances, compatibility
-- request rows, or supplier-side tables.

-- W1: draft products are not publicly readable; staff with products.read are.
drop policy if exists catalogue_read on products;
create policy catalogue_read on products
  for select using (
    publication_status <> 'draft'
    or public.has_staff_permission('products.read')
  );

-- W2: supplier SKUs stay internal; other identifier types remain public
-- (part numbers are shown on the storefront).
drop policy if exists identifiers_read on product_identifiers;
create policy identifiers_read on product_identifiers
  for select using (
    type <> 'supplier_sku'
    or public.has_staff_permission('products.read')
  );

-- W3: Pluck-owned stock quantities are internal (storefront availability is
-- published on products.availability, which stays public).
drop policy if exists inventory_read on inventory_balances;
create policy inventory_read on inventory_balances
  for select using (public.has_staff_permission('inventory.read'));

-- W4: orders readable by their owner (customer_profiles linkage) or staff.
-- Guest checkout rows (customer_id null) are staff-visible only.
drop policy if exists orders_read_auth on orders;
create policy orders_read_owner on orders
  for select using (
    (
      customer_id is not null
      and customer_id in (select id from customer_profiles where auth_user_id = auth.uid())
    )
    or public.has_staff_permission('orders.read')
  );

-- W7: clients may only ever create pre-confirmation records. Commercial
-- states (confirmed/paid/shipped/delivered/cancelled) are service-role only,
-- which also enforces "no payment state for new B2B orders".
drop policy if exists orders_insert on orders;
create policy orders_insert on orders
  for insert with check (status in ('pending_confirmation', 'awaiting_availability'));

-- No client update/delete path on orders at all (state transitions are
-- staff/server operations in a later phase).

-- W5: order items visible with their order; quote rows are staff-only.
drop policy if exists order_items_read_auth on order_items;
create policy order_items_read_owner on order_items
  for select using (
    order_id in (
      select id from orders
      where customer_id in (select id from customer_profiles where auth_user_id = auth.uid())
    )
    or public.has_staff_permission('orders.read')
  );

drop policy if exists quotes_read_auth on quotes;
create policy quotes_read_staff on quotes
  for select using (public.has_staff_permission('orders.read'));

drop policy if exists quote_items_read_auth on quote_items;
create policy quote_items_read_staff on quote_items
  for select using (public.has_staff_permission('orders.read'));

-- Inserts for the guest checkout/quote flow are preserved (storefront
-- continuity) — they are pre-confirmation records only.
drop policy if exists order_items_insert on order_items;
create policy order_items_insert on order_items
  for insert with check (true);

drop policy if exists quotes_insert on quotes;
create policy quotes_insert on quotes
  for insert with check (true);

drop policy if exists quote_items_insert on quote_items;
create policy quote_items_insert on quote_items
  for insert with check (true);

-- W6: compatibility/contact requests — public insert kept, staff-only read
-- (customer PII is no longer exposed to every authenticated user).
drop policy if exists requests_read_auth on compatibility_requests;
create policy requests_read_staff on compatibility_requests
  for select using (public.has_staff_permission('orders.read'));

-- Supplier-side tables: staff reads only (supplier cost and raw payloads are
-- internal). Public reads were already denied in 0001; extend to staff.
drop policy if exists no_public_supplier_products on supplier_products;
create policy supplier_products_staff_read on supplier_products
  for select using (public.has_staff_permission('suppliers.read'));

drop policy if exists no_public_price_history on supplier_price_history;
create policy supplier_price_history_staff_read on supplier_price_history
  for select using (public.has_staff_permission('suppliers.read'));

-- ── 7. Bootstrap note ───────────────────────────────────────────────────────
-- There is no public administrator registration endpoint and no default
-- administrator. The first SUPER_ADMIN is assigned out-of-band with the
-- service role (Supabase Dashboard SQL editor or `supabase db …` with the
-- service key) following docs/phase-02/03-security-and-authorization.md §7.
