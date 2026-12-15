-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — migration 0007: B2B BUYER VERIFICATION (Phase 02B)
--
-- Numbering note: the Phase 02B prompt originally named this file
-- `0004_b2b_buyer_verification.sql`; migrations 0004–0006 were subsequently
-- taken by Phase 02A forward-only correctives, so this file is 0007.
-- Forward-only rule observed: no existing migration is rewritten.
--
-- Scope (Phase 02B):
--   * Buyer organisation profiles on customer_profiles + verification
--     workflow states (unverified → pending → verified | rejected).
--   * assertBuyerEligibleForCommercialOrdering() — database-layer gate:
--     commercial (signed-in buyer) orders are only creatable by VERIFIED
--     buyers; guest/retail checkout (customer_id IS NULL) is unchanged.
--   * SEC-02A-003 remediation: orders.owner_key + order_items.owner_key and
--     the SECURITY DEFINER helper order_item_parent_allows() — clients can
--     only append items to OPEN orders whose owner_key they know, closing
--     injection into someone else's open order.
--   * Staff RLS: buyers.read (queue read) / buyers.verify (approve|reject).
--   * customer_profiles_verification_guard trigger: self-provisioned buyers
--     can never set verification_status to verified/rejected themselves
--     (RLS cannot express column transitions — the trigger can).
--   * record_audit() — SECURITY DEFINER audit writer for server actions
--     (client roles hold no INSERT grant on audit_logs by design).
--
-- Standing decisions honoured: verified-buyer B2B ordering; no payments;
-- retail/guest flow preserved; append-only audit; no client write path to
-- staff tables.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Buyer profile fields ─────────────────────────────────────────────────

alter table customer_profiles
  add column if not exists company_name text,
  add column if not exists rc_number text,
  add column if not exists business_address text,
  add column if not exists verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  add column if not exists verification_note text,
  add column if not exists verification_submitted_at timestamptz,
  add column if not exists verified_by uuid references staff_profiles(id) on delete set null,
  add column if not exists verified_at timestamptz;

-- A buyer may only be 'verified' when an organisation name is on file.
alter table customer_profiles
  drop constraint if exists chk_buyer_verified_requires_company;
alter table customer_profiles
  add constraint chk_buyer_verified_requires_company
  check (verification_status <> 'verified' or company_name is not null);

create index if not exists customer_profiles_verification_idx
  on customer_profiles(verification_status);

-- ── 2. Commercial-ordering eligibility (database layer) ─────────────────────
-- Called from the orders INSERT RLS policy and from server code. Returns a
-- boolean (the prompt's name is kept verbatim). SECURITY DEFINER so the
-- policy subquery does not re-enter customer_profiles RLS; pinned search_path;
-- EXECUTE is granted to anon/authenticated because policies call it under
-- those roles (lesson from SEC-02A-005 — the function can only ever answer
-- about a caller-supplied UUID and returns false without a verified row).

create or replace function public.assertBuyerEligibleForCommercialOrdering(p_customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from customer_profiles
    where id = p_customer_id
      and verification_status = 'verified'
  );
$$;

revoke all on function public.assertBuyerEligibleForCommercialOrdering(uuid) from public;
grant execute on function public.assertBuyerEligibleForCommercialOrdering(uuid)
  to anon, authenticated, service_role;

-- ── 3. Order ownership (SEC-02A-003 remediation) ────────────────────────────
-- owner_key is a client-known secret for guest checkout: the party that
-- creates the order knows its key and may append items to it while it is
-- still pre-confirmation. Everyone else (including other anon sessions)
-- cannot guess a UUIDv4. Staff/service writes bypass RLS entirely.

alter table orders
  add column if not exists owner_key uuid not null default gen_random_uuid();

alter table order_items
  add column if not exists owner_key uuid;

create or replace function public.order_item_parent_allows(p_order_id uuid, p_owner_key uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from orders o
    where o.id = p_order_id
      and o.status in ('pending_confirmation', 'awaiting_availability')
      and o.owner_key = p_owner_key
  );
$$;

revoke all on function public.order_item_parent_allows(uuid, uuid) from public;
grant execute on function public.order_item_parent_allows(uuid, uuid)
  to anon, authenticated, service_role;

-- Items may only be appended to an OPEN order the caller owns (owner_key
-- matches). Replaces the 0006 state-only guard; the state half is preserved
-- inside the helper. order_parent_is_open() from 0006 is kept (referenced by
-- schema verification) but no longer backs this policy.
drop policy if exists order_items_insert on order_items;
create policy order_items_insert on order_items
  for insert with check (public.order_item_parent_allows(order_id, owner_key));

-- ── 4. Orders INSERT: commercial orders require a verified, owned buyer ─────
-- Guest/retail (customer_id IS NULL) unchanged. Signed-in buyers must own
-- the customer row AND be verified — the application layer additionally
-- refuses early with a friendly message, but this policy is authoritative.

-- orders_read_owner EXTENDED (not replaced): the 0003 definition let the
-- attributed customer and orders.read staff read a row; guest rows
-- (customer_id null) were staff-only, which made PostgREST INSERT…RETURNING
-- fail for anonymous checkout (the insert could not be read back). Add the
-- third branch: whoever presents the row's owner_key via the X-Owner-Key
-- request header (the checkout API always sets it) may read it. owner_key is
-- a 128-bit capability secret — unguessable — so this exposes nothing else.
drop policy if exists orders_read_owner on orders;
create policy orders_read_owner on orders
  for select using (
    (
      customer_id is not null
      and customer_id in (select id from customer_profiles where auth_user_id = auth.uid())
    )
    or public.has_staff_permission('orders.read')
    or (
      owner_key is not null
      -- PostgREST (PG14+, incl. Supabase) exposes headers as ONE JSON GUC:
      -- current_setting('request.headers', true)::json->>'x-owner-key'.
      -- The legacy request.header.x-owner-key name is invalid on PG14+.
      and owner_key::text = nullif(current_setting('request.headers', true), '')::json
        ->> 'x-owner-key'
    )
  );

drop policy if exists orders_insert on orders;
create policy orders_insert on orders
  for insert with check (
    status in ('pending_confirmation', 'awaiting_availability')
    and (
      customer_id is null
      or (
        customer_id in (select id from customer_profiles where auth_user_id = auth.uid())
        and public.assertBuyerEligibleForCommercialOrdering(customer_id)
      )
    )
  );

-- ── 5. Staff RLS for the verification queue ─────────────────────────────────
-- Read: buyers.read holders see the whole buyer roster (badge display).
-- Verify: buyers.verify holders may approve/reject. Buyers keep their
-- existing self read/write/update policies for their own row.

drop policy if exists customer_profiles_admin_read on customer_profiles;
create policy customer_profiles_admin_read on customer_profiles
  for select using (public.has_staff_permission('buyers.read'));

drop policy if exists customer_profiles_admin_verify on customer_profiles;
create policy customer_profiles_admin_verify on customer_profiles
  for update using (public.has_staff_permission('buyers.verify'))
  with check (public.has_staff_permission('buyers.verify'));

-- ── 6. Verification status guard trigger ────────────────────────────────────
-- RLS policies cannot distinguish column transitions, so a trigger enforces:
--   * INSERT by clients: only 'unverified' or 'pending' (self-application).
--   * UPDATE: only buyers.verify holders may move a row INTO 'verified' or
--     'rejected'. Buyers may still submit ('pending') and resubmit after
--     rejection. Direct database access (no JWT claim) and the service role
--     are trusted paths (SQL editor / server processes).

create or replace function public.customer_profiles_verification_guard()
returns trigger
language plpgsql
as $$
declare
  v_role text := nullif(current_setting('request.jwt.claim.role', true), '');
  v_claims text := nullif(current_setting('request.jwt.claims', true), '');
begin
  -- PostgREST presents identities as request.jwt.claims JSON (the local shim
  -- and current PostgREST both do); older deployments may set the flattened
  -- request.jwt.claim.role instead. Absence of a claim means direct database
  -- access (SQL editor / psql) — a trusted path, as is the service role.
  if v_role is null and v_claims is not null and left(v_claims, 1) = '{' then
    v_role := v_claims::jsonb ->> 'role';
  end if;
  if v_claims is not null and v_claims <> '' and left(v_claims, 1) <> '{' then
    v_role := coalesce(v_role, 'anon');
  end if;

  if v_role is null or v_role = 'service_role' then
    return new; -- trusted path: SQL editor / service-role server code
  end if;

  if tg_op = 'INSERT' then
    if new.verification_status not in ('unverified', 'pending')
       and not public.has_staff_permission('buyers.verify') then
      raise exception 'buyers may only be created as unverified or pending (got %)', new.verification_status;
    end if;
  else
    if new.verification_status is distinct from old.verification_status
       and new.verification_status in ('verified', 'rejected')
       and not public.has_staff_permission('buyers.verify') then
      raise exception 'only buyers.verify holders may approve or reject a buyer';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists customer_profiles_verification_guard on customer_profiles;
create trigger customer_profiles_verification_guard
  before insert or update on customer_profiles
  for each row execute function public.customer_profiles_verification_guard();

-- ── 7. Audit writer for server actions ──────────────────────────────────────
-- Client roles hold no INSERT grant on audit_logs (0003, by design) and the
-- append-only trigger protects even the service role. Server actions run as
-- the signed-in staff session, so they write through this SECURITY DEFINER
-- helper: actor is taken from the JWT (auth.uid()), never from client input.

create or replace function public.record_audit(
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_before jsonb default null,
  p_after jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into audit_logs (actor_user_id, action, entity_type, entity_id, before_state, after_state)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_before, p_after);
end;
$$;

revoke all on function public.record_audit(text, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.record_audit(text, text, text, jsonb, jsonb)
  to authenticated, service_role;
