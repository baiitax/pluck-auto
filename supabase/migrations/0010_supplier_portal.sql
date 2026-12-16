-- ─────────────────────────────────────────────────────────────────────────────
-- 0010 — Supplier portal: role, supplier link, scoped RLS, provisioning.
--
-- The supplier dashboard is gated at /admin/login like every staff surface,
-- but a SUPPLIER is deliberately NOT part of the admin permission matrix
-- (tests/admin-permissions.test.ts keeps that matrix ↔ migration 0003 in
-- parity — this role is seeded here, outside it, and carries no
-- role_permissions rows). Existing supplier policies are permission-based
-- and therefore GLOBAL (suppliers.read sees every supplier); suppliers must
-- never receive those permissions. Instead this migration adds policies
-- scoped by current_supplier_id() so a supplier session can only ever read
-- its own rows and append prices for its own products.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Link a staff login to a supplier record ───────────────────────────────
alter table staff_profiles
  add column if not exists supplier_id uuid references suppliers(id) on delete set null;

create index if not exists idx_staff_profiles_supplier_id
  on staff_profiles (supplier_id) where supplier_id is not null;

-- ── 2. SUPPLIER role (no permissions — scoping is policy-level) ──────────────
-- staff_roles carries a closed-set CHECK constraint — extend it first.
alter table staff_roles drop constraint if exists staff_roles_name_check;
alter table staff_roles add constraint staff_roles_name_check check (name = any (array[
  'SUPER_ADMIN'::text, 'ADMIN'::text, 'INVENTORY_MANAGER'::text,
  'ORDER_MANAGER'::text, 'BUYER_MANAGER'::text, 'PROCUREMENT_MANAGER'::text,
  'FULFILMENT_MANAGER'::text, 'FINANCE_VIEWER'::text, 'AUDITOR'::text,
  'SUPPLIER'::text
]));

insert into staff_roles (name, description) values
  ('SUPPLIER', 'External supplier portal — scoped to one linked supplier record')
on conflict (name) do nothing;

-- ── 3. current_supplier_id() — the linked supplier of the signed-in staff ────
create or replace function public.current_supplier_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select sp.supplier_id
  from staff_profiles sp
  where sp.auth_user_id = auth.uid()
    and sp.is_active = true
  limit 1;
$$;

revoke all on function public.current_supplier_id() from public, anon;
grant execute on function public.current_supplier_id() to authenticated, service_role;

-- ── 4. Staff write policies for the staff.manage module ──────────────────────
-- (0003 shipped read-only staff policies; provisioning needs insert/update.)
drop policy if exists staff_profiles_insert on staff_profiles;
create policy staff_profiles_insert on staff_profiles
  for insert with check (public.has_staff_permission('staff.manage'));

drop policy if exists staff_profiles_update on staff_profiles;
create policy staff_profiles_update on staff_profiles
  for update
  using (public.has_staff_permission('staff.manage'))
  with check (public.has_staff_permission('staff.manage'));

drop policy if exists staff_role_assignments_insert on staff_role_assignments;
create policy staff_role_assignments_insert on staff_role_assignments
  for insert with check (public.has_staff_permission('staff.manage'));

-- Table privilege: RLS policies only bite once the grant exists (staff page
-- activation toggles UPDATE staff_profiles under the staff.manage policy).
grant update on staff_profiles to authenticated;
grant update on staff_role_assignments to authenticated;

-- ── 5. Supplier-scoped reads (additive — admin policies keep working) ────────
drop policy if exists supplier_products_supplier_read on supplier_products;
create policy supplier_products_supplier_read on supplier_products
  for select using (supplier_id = public.current_supplier_id());

drop policy if exists supplier_price_history_supplier_read on supplier_price_history;
create policy supplier_price_history_supplier_read on supplier_price_history
  for select using (
    exists (
      select 1
      from supplier_products sp
      where sp.id = supplier_price_history.supplier_product_id
        and sp.supplier_id = public.current_supplier_id()
    )
  );

-- Suppliers may append cost observations for THEIR OWN products only.
-- (The 0009 suppliers.write policy stays staff-global and is unchanged.)
drop policy if exists supplier_price_history_supplier_insert on supplier_price_history;
create policy supplier_price_history_supplier_insert on supplier_price_history
  for insert with check (
    price_ngn > 0
    and exists (
      select 1
      from supplier_products sp
      where sp.id = supplier_price_history.supplier_product_id
        and sp.supplier_id = public.current_supplier_id()
    )
  );

-- ── 6. admin_provision_supplier() — one atomic call creates the auth user,
--       the staff profile and the SUPPLIER role assignment. Self-guarded with
--       staff.manage so the grant alone is useless without the role; no
--       service-role key ever enters the application. ────────────────────────
create or replace function public.admin_provision_supplier(
  p_email text,
  p_password text,
  p_full_name text,
  p_phone text default null,
  p_supplier_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_profile_id uuid;
  v_role_id uuid;
begin
  if not public.has_staff_permission('staff.manage') then
    raise exception 'staff_manage_required';
  end if;

  if p_supplier_id is null or not exists (select 1 from suppliers where id = p_supplier_id) then
    raise exception 'unknown_supplier';
  end if;
  if p_email is null or position('@' in trim(p_email)) = 0 then
    raise exception 'invalid_email';
  end if;
  if p_password is null or length(p_password) < 8 then
    raise exception 'password_too_short';
  end if;
  if p_full_name is null or length(trim(p_full_name)) = 0 then
    raise exception 'name_required';
  end if;
  if exists (select 1 from staff_profiles where lower(email) = lower(trim(p_email))) then
    raise exception 'email_already_staff';
  end if;

  -- Auth user (hosted auth is mailer_autoconfirm — no confirmation token).
  -- Mirror the exact row shape GoTrue writes: every token column empty
  -- string (NULL in email_change breaks GoTrue's login query) and the same
  -- metadata claims, so password login works against this row.
  v_user_id := gen_random_uuid();
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, -- confirmed_at is GENERATED (LEAST(email, phone)) — never inserted
    raw_app_meta_data, raw_user_meta_data,
    recovery_token, confirmation_token,
    email_change, email_change_token_new, email_change_token_current,
    phone_change, phone_change_token, reauthentication_token,
    created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    lower(trim(p_email)),
    extensions.crypt(p_password, extensions.gen_salt('bf', 10)), -- pgcrypto lives in extensions schema
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('email_verified', true),
    '', '',
    '', '', '',
    '', '', '',
    now(), now()
  );

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', lower(trim(p_email)),
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    v_user_id::text,
    now(), now(), now()
  );

  insert into staff_profiles (auth_user_id, full_name, email, phone, is_active, supplier_id)
  values (
    v_user_id,
    trim(p_full_name),
    lower(trim(p_email)),
    nullif(trim(coalesce(p_phone, '')), ''),
    true,
    p_supplier_id
  )
  returning id into v_profile_id;

  select id into v_role_id from staff_roles where name = 'SUPPLIER';
  if v_role_id is null then
    raise exception 'supplier_role_missing';
  end if;

  insert into staff_role_assignments (staff_profile_id, role_id, assigned_by)
  values (
    v_profile_id,
    v_role_id,
    (select id from staff_profiles where auth_user_id = auth.uid() limit 1)
  );

  return v_profile_id;
end;
$$;

revoke all on function public.admin_provision_supplier(text, text, text, text, uuid) from public, anon;
grant execute on function public.admin_provision_supplier(text, text, text, text, uuid)
  to authenticated, service_role;
