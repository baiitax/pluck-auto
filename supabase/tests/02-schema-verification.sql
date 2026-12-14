-- ─────────────────────────────────────────────────────────────────────────────
-- Phase 02A — schema verification queries (emitted as evidence rows).
-- Executed by scripts/run-rls-tests.mjs after the full migration chain.
-- Every check prints  OK <label>  or raises  VERIFY-FAIL <label>.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_n bigint;
  v_txt text;
  v_ok boolean;
begin
  -- 1. Admin tables exist
  select count(*) into v_n from information_schema.tables
  where table_schema = 'public' and table_name in
    ('staff_profiles','staff_roles','staff_role_assignments','role_permissions','audit_logs');
  if v_n <> 5 then raise exception 'VERIFY-FAIL admin tables present (%/5)', v_n; end if;
  raise notice 'OK admin tables present (5/5)';

  -- 2. RLS enabled on admin tables AND on every Phase 01 public table
  select count(*) into v_n from pg_class c
  join pg_namespace ns on ns.oid = c.relnamespace
  where ns.nspname = 'public' and c.relkind = 'r'
    and c.relname in ('products','product_categories','product_brands','suppliers',
      'vehicle_makes','vehicle_models','vehicle_variants','product_identifiers',
      'product_media','product_fitments','supplier_products','supplier_price_history',
      'inventory_balances','customer_profiles','customer_vehicles','carts','cart_items',
      'orders','order_items','quotes','quote_items','compatibility_requests',
      'staff_profiles','staff_roles','staff_role_assignments','role_permissions','audit_logs')
    and c.relrowsecurity = false;
  if v_n <> 0 then raise exception 'VERIFY-FAIL RLS disabled on % tables', v_n; end if;
  raise notice 'OK row level security enabled on all 27 tables';

  -- 3. Primary keys on admin tables
  select count(*) into v_n from pg_constraint
  where contype = 'p' and conrelid::regclass::text in
    ('staff_profiles','staff_roles','staff_role_assignments','role_permissions','audit_logs');
  if v_n <> 5 then raise exception 'VERIFY-FAIL admin primary keys (%/5)', v_n; end if;
  raise notice 'OK admin primary keys (5/5)';

  -- 4. Foreign keys
  select count(*) into v_n from pg_constraint
  where contype = 'f' and conrelid::regclass::text in
    ('staff_profiles','staff_role_assignments','role_permissions','audit_logs');
  if v_n < 5 then raise exception 'VERIFY-FAIL admin foreign keys (% < 5)', v_n; end if;
  raise notice 'OK admin foreign keys (%)', v_n;

  -- 5. Uniqueness (auth_user_id, role name, staff/role pair, role/permission pair)
  select count(*) into v_n from pg_index i
  where i.indisunique and i.indrelid::regclass::text in
    ('staff_profiles','staff_roles','staff_role_assignments','role_permissions');
  if v_n < 4 then raise exception 'VERIFY-FAIL admin unique indexes (% < 4)', v_n; end if;
  raise notice 'OK admin unique constraints/indexes (%)', v_n;

  -- 6. CHECK constraints on admin tables
  --    staff_profiles: full_name, email; staff_roles: name enum;
  --    role_permissions: permission_key → 4 expected
  select count(*) into v_n from pg_constraint
  where contype = 'c' and conrelid::regclass::text in
    ('staff_profiles','staff_roles','role_permissions','audit_logs');
  if v_n < 4 then raise exception 'VERIFY-FAIL admin check constraints (% < 4)', v_n; end if;
  raise notice 'OK admin check constraints (%)', v_n;

  -- 7. Required indexes
  select count(*) into v_n from pg_indexes
  where schemaname = 'public' and indexname in (
    'staff_profiles_auth_user_idx','staff_profiles_active_idx',
    'staff_role_assignments_profile_idx','staff_role_assignments_role_idx',
    'role_permissions_role_idx','audit_logs_actor_idx',
    'audit_logs_entity_idx','audit_logs_created_idx');
  if v_n <> 8 then raise exception 'VERIFY-FAIL admin indexes (%/8)', v_n; end if;
  raise notice 'OK admin indexes (8/8)';

  -- 8. SECURITY DEFINER functions: pinvocability, search_path, execute ACL
  for v_txt in
    select proname from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in
      ('is_active_staff','has_staff_permission','staff_permission_keys','order_parent_is_open')
  loop
    if not exists (
      select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = v_txt
        and p.prosecdef = true
        and p.proconfig @> array['search_path=public']
    ) then
      raise exception 'VERIFY-FAIL % is not SECURITY DEFINER with pinned search_path', v_txt;
    end if;
    raise notice 'OK SECURITY DEFINER + search_path pinned: %', v_txt;
  end loop;

  -- anon EXECUTE matrix: the two helpers referenced by public-table policies
  -- are executable by anon (0004) and must answer false; staff_permission_keys
  -- (full permission list, server-side only) stays denied to anon.
  if not has_function_privilege('anon', 'public.has_staff_permission(text)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon lost has_staff_permission execute (public policies need it)';
  end if;
  if not has_function_privilege('anon', 'public.is_active_staff()', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon lost is_active_staff execute (staff self-read policies need it)';
  end if;
  if has_function_privilege('anon', 'public.staff_permission_keys()', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon can execute staff_permission_keys';
  end if;
  set local role anon;
  select public.has_staff_permission('products.read') into v_ok;
  if v_ok then reset role; raise exception 'VERIFY-FAIL anon has_staff_permission returned true'; end if;
  select public.is_active_staff() into v_ok;
  reset role;
  if v_ok then
    raise exception 'VERIFY-FAIL anon is_active_staff returned true';
  end if;
  raise notice 'OK anon execute matrix: policy helpers callable and return false; staff_permission_keys denied';

  if not has_function_privilege('authenticated', 'public.has_staff_permission(text)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL authenticated lost has_staff_permission';
  end if;
  if not has_function_privilege('anon', 'public.order_parent_is_open(uuid)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon lost order_parent_is_open (checkout regression)';
  end if;
  raise notice 'OK minimum execute grants present (authenticated helpers + checkout guard)';

  -- 9. Audit append-only trigger + trigger function
  if not exists (
    select 1 from pg_trigger t
    where t.tgrelid = 'audit_logs'::regclass
      and t.tgname = 'audit_logs_append_only'
      and t.tgisinternal = false
  ) then
    raise exception 'VERIFY-FAIL audit append-only trigger missing';
  end if;
  raise notice 'OK audit_logs append-only trigger present';

  -- 10. Client roles hold no write grants on admin tables
  select count(*) into v_n from information_schema.role_table_grants
  where table_schema = 'public' and table_name in
    ('staff_profiles','staff_roles','staff_role_assignments','role_permissions','audit_logs')
    and grantee in ('anon','authenticated')
    and privilege_type in ('INSERT','UPDATE','DELETE','TRUNCATE');
  if v_n <> 0 then raise exception 'VERIFY-FAIL client write grants on admin tables: %', v_n; end if;
  raise notice 'OK no client write/TRUNCATE grants on administrative tables';

  -- 11. Permission matrix totals (parity with src/lib/admin/permissions.ts)
  select count(*) into v_n from role_permissions;
  if v_n <> 69 then raise exception 'VERIFY-FAIL role_permissions total % != 69', v_n; end if;
  select count(*) into v_n from staff_roles;
  if v_n <> 9 then raise exception 'VERIFY-FAIL staff_roles count % != 9', v_n; end if;
  raise notice 'OK role matrix seeded: 9 roles, 69 grants (17 permissions)';

  -- 12. Policies inventory sanity (key policies exist)
  if not exists (select 1 from pg_policies where tablename = 'products' and policyname = 'catalogue_read')
     or not exists (select 1 from pg_policies where tablename = 'orders' and policyname = 'orders_insert')
     or not exists (select 1 from pg_policies where tablename = 'audit_logs' and policyname = 'audit_logs_staff_read')
     or not exists (select 1 from pg_policies where tablename = 'staff_profiles' and policyname = 'staff_profiles_admin_read')
     or not exists (select 1 from pg_policies where tablename = 'order_items' and policyname = 'order_items_insert') then
    raise exception 'VERIFY-FAIL expected hardened policies missing';
  end if;
  raise notice 'OK hardened policy set present (catalogue/orders/audit/staff/order_items)';

  raise notice 'SCHEMA VERIFICATION PASSED';
end $$;
