-- 0009 — Admin operational writes, Batch 2: inventory adjustments,
-- supplier cost observations and selling-price approvals.
--
-- Companion to 0008 (orders & supplier mappings). Each policy uses the
-- same has_staff_permission() gate pattern; the products price guard
-- trigger enforces a column boundary so the pricing editor cannot become
-- a general catalogue editor.

-- ── 1. Inventory balances: record & adjust (inventory.write) ───────────

drop policy if exists inventory_insert on inventory_balances;
create policy inventory_insert on inventory_balances
  for insert with check (public.has_staff_permission('inventory.write'));

drop policy if exists inventory_update on inventory_balances;
create policy inventory_update on inventory_balances
  for update
  using (public.has_staff_permission('inventory.write'))
  with check (public.has_staff_permission('inventory.write'));

-- ── 2. Supplier cost ledger: append-only (suppliers.write) ─────────────

drop policy if exists supplier_price_history_insert on supplier_price_history;
create policy supplier_price_history_insert on supplier_price_history
  for insert with check (public.has_staff_permission('suppliers.write'));

-- ── 3. Selling prices: pricing.approve, price columns only ─────────────

drop policy if exists products_price_update on products;
create policy products_price_update on products
  for update
  using (public.has_staff_permission('pricing.approve'))
  with check (public.has_staff_permission('pricing.approve'));

-- Staff sessions (jwt role = authenticated) may change ONLY price_ngn,
-- price_status and updated_at through this path. Direct SQL sessions (no
-- jwt claims) and service_role bypass the guard so seeds, sync scripts and
-- future webhooks keep their full update paths.
create or replace function public.enforce_price_column_guard()
returns trigger
language plpgsql
as $$
begin
  if coalesce(
       current_setting('request.jwt.claims', true)::json ->> 'role',
       ''
     ) <> 'authenticated' then
    return new;
  end if;

  if (to_jsonb(new) - 'price_ngn' - 'price_status' - 'updated_at')
     is distinct from
     (to_jsonb(old) - 'price_ngn' - 'price_status' - 'updated_at') then
    raise exception
      'Pricing edits may only change price_ngn, price_status and updated_at';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_price_column_guard() from public, anon;
grant execute on function public.enforce_price_column_guard() to authenticated, service_role;

drop trigger if exists products_price_guard on products;
create trigger products_price_guard
  before update on products
  for each row
  execute function public.enforce_price_column_guard();
