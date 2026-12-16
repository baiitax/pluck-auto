-- Migration: 0011_supplier_product_crud
-- Supplier-owned CRUD on their own SKUs plus an optional catalogue mapping
-- SUGGESTION. Procurement keeps review_status (approve/reject) — a supplier
-- can never flip it, and the append-only price ledger is protected by a
-- delete guard (price history cascades on product delete in 0001).
--
-- Applied: yes (hosted, via Management API).

-- ── 1. Table grants ───────────────────────────────────────────────────────
-- RLS policies only bite once the grant exists (lesson: staff_profiles).

grant insert, update, delete on supplier_products to authenticated;

-- ── 2. Supplier policies (own rows only) ──────────────────────────────────

drop policy if exists supplier_products_supplier_insert on supplier_products;
create policy supplier_products_supplier_insert on supplier_products
  for insert
  with check (
    supplier_id = public.current_supplier_id()
    and review_status = 'pending'
  );

drop policy if exists supplier_products_supplier_update on supplier_products;
create policy supplier_products_supplier_update on supplier_products
  for update
  using (supplier_id = public.current_supplier_id())
  with check (supplier_id = public.current_supplier_id());

drop policy if exists supplier_products_supplier_delete on supplier_products;
create policy supplier_products_supplier_delete on supplier_products
  for delete
  using (supplier_id = public.current_supplier_id());

-- ── 3. Write guard: procurement-owned columns ─────────────────────────────
-- Suppliers may edit identity fields (sku / name / part number) and their
-- mapping suggestion while the row is pending. review_status, raw_payload,
-- supplier_id and created_at never change on their watch. Staff holding
-- suppliers.write and the service role (auth.uid() is null) keep full
-- updates for mapping reviews and imports.

create or replace function public.supplier_products_write_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null or public.has_staff_permission('suppliers.write') then
    return new;
  end if;

  if new.supplier_id is distinct from old.supplier_id
     or new.review_status is distinct from old.review_status
     or new.raw_payload is distinct from old.raw_payload
     or new.created_at is distinct from old.created_at then
    raise exception 'supplier_products_write_forbidden'
      using errcode = '42501';
  end if;

  if new.canonical_product_id is distinct from old.canonical_product_id
     and old.review_status <> 'pending' then
    raise exception 'supplier_products_mapping_locked'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_products_write_guard on supplier_products;
create trigger supplier_products_write_guard
  before update on supplier_products
  for each row
  execute function public.supplier_products_write_guard();

-- ── 4. updated_at touch (all writers) ─────────────────────────────────────

create or replace function public.supplier_products_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists supplier_products_touch on supplier_products;
create trigger supplier_products_touch
  before update on supplier_products
  for each row
  execute function public.supplier_products_touch();

-- ── 5. Delete guard: append-only price ledger ─────────────────────────────
-- 0001 defines supplier_price_history.supplier_product_id on delete cascade,
-- so an unguarded product delete would silently erase audit rows. Block it.

create or replace function public.supplier_products_delete_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1 from supplier_price_history
    where supplier_product_id = old.id
  ) then
    raise exception 'supplier_product_has_prices'
      using errcode = '55006';
  end if;
  return old;
end;
$$;

drop trigger if exists supplier_products_delete_guard on supplier_products;
create trigger supplier_products_delete_guard
  before delete on supplier_products
  for each row
  execute function public.supplier_products_delete_guard();
