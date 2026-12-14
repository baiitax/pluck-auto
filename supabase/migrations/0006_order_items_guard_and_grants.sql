-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — migration 0006 (forward-only corrective)
--
-- Reason (Phase 02A.3 staging validation, finding SEC-02A-002):
-- 0003 kept `order_items_insert WITH CHECK (true)` to preserve the guest
-- checkout flow. Validation proved this also allowed a client to append
-- items to ANY existing order — including orders in commercial states
-- (local harness evidence:
-- docs/phase-02/evidence/rls-red2-order-guard.log). Order ownership cannot
-- be proven for guest rows without an architecture change (deferred to
-- Phase 02B), but state-gating is possible now:
--
--   * order_parent_is_open() — SECURITY DEFINER helper that checks only
--     whether the parent order is still pre-confirmation. Needed as DEFINER
--     because the inserting role (anon, guest checkout) cannot SELECT the
--     parent under orders RLS; the helper reads as its owner with a pinned
--     search_path and exposes a boolean for a caller-supplied UUID only.
--   * order_items inserts are allowed only into open pre-confirmation
--     orders — injection into confirmed/closed orders is denied.
--   * Storefront checkout keeps working: it always inserts items into the
--     order it just created in `pending_confirmation`/`awaiting_availability`
--     (regression-tested as T14.16).
--
-- Additionally hardens client-role table privileges for hosted projects whose
-- platform defaults may be broader than least-privilege: TRUNCATE, REFERENCES
-- and TRIGGER are revoked from anon/authenticated on all current public
-- tables (idempotent; application code never uses them). Future migrations
-- creating tables must repeat this pattern or rely on least-privilege
-- default privileges.
--
-- Residual (documented, not fixable here): order items can still be appended
-- to someone else's OPEN order because guest orders carry no ownership
-- marker. Remediation requires an order-ownership/session column — an
-- architecture decision scheduled for the Phase 02B order module
-- (finding SEC-02A-003, MEDIUM).
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.order_parent_is_open(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from orders
    where id = p_order_id
      and status in ('pending_confirmation', 'awaiting_availability')
  );
$$;

-- EXECUTE must include anon: the guest checkout API writes order_items
-- through the anon key. The helper returns a boolean for a caller-supplied
-- UUID only (UUIDs are unguessable; no row data is exposed).
revoke all on function public.order_parent_is_open(uuid) from public;
grant execute on function public.order_parent_is_open(uuid)
  to anon, authenticated, service_role;

drop policy if exists order_items_insert on order_items;
create policy order_items_insert on order_items
  for insert with check (public.order_parent_is_open(order_id));

-- Idempotent least-privilege hardening for client roles on existing tables.
revoke truncate, references, trigger
  on audit_logs, staff_profiles, staff_roles, staff_role_assignments, role_permissions
  from anon, authenticated;
revoke truncate, references, trigger
  on all tables in schema public
  from anon, authenticated;
