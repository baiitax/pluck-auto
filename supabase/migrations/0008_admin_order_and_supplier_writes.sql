-- 0008 — Admin operational writes: order status transitions & supplier SKU
-- mapping reviews (admin portal build-out, Batch 1).
--
-- Before this migration the staff session could only SELECT orders and
-- supplier_products: every write path failed silently at RLS (0 rows
-- affected). This adds the two missing UPDATE policies, both gated by the
-- same has_staff_permission() guard pattern used by 0003/0007, plus a
-- workflow guard trigger for orders so status can only move forward along
-- the approved paths (mirrored in src/lib/admin/orders.ts).
--
-- Staff profile writes are deliberately NOT added: role provisioning and
-- activation stay read-only until the staff.manage module lands.

-- ── 1. Orders: staff status transitions ────────────────────────────────

drop policy if exists orders_update on orders;
create policy orders_update on orders
  for update
  using (public.has_staff_permission('orders.write'))
  with check (public.has_staff_permission('orders.write'));

-- Forward-only status workflow. service_role (webhooks/backfills) bypasses
-- the guard; every other writer — including direct SQL sessions — must
-- follow the approved paths. Terminal states are delivered and cancelled.
create or replace function public.enforce_order_status_transition()
returns trigger
language plpgsql
as $$
begin
  if coalesce(
       current_setting('request.jwt.claims', true)::json ->> 'role',
       ''
     ) = 'service_role' then
    return new;
  end if;

  if new.status = old.status then
    return new;
  end if;

  if
    (old.status = 'pending_confirmation'
      and new.status in ('awaiting_availability', 'confirmed', 'cancelled'))
    or (old.status = 'awaiting_availability'
      and new.status in ('confirmed', 'cancelled'))
    or (old.status = 'confirmed'
      and new.status in ('paid', 'cancelled'))
    or (old.status = 'paid'
      and new.status in ('shipped', 'cancelled'))
    or (old.status = 'shipped'
      and new.status = 'delivered')
  then
    return new;
  end if;

  raise exception 'Invalid order status transition: % -> %',
    old.status, new.status;
end;
$$;

revoke all on function public.enforce_order_status_transition() from public, anon;
grant execute on function public.enforce_order_status_transition() to authenticated, service_role;

drop trigger if exists order_status_guard on orders;
create trigger order_status_guard
  before update of status on orders
  for each row
  when (old.status is distinct from new.status)
  execute function public.enforce_order_status_transition();

-- ── 2. Supplier SKU mapping reviews ────────────────────────────────────

drop policy if exists supplier_products_update on supplier_products;
create policy supplier_products_update on supplier_products
  for update
  using (public.has_staff_permission('suppliers.write'))
  with check (public.has_staff_permission('suppliers.write'));
