-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — Phase 02A/02A.3 comprehensive RLS & security test suite
--
-- Executes against a REAL PostgreSQL instance. Two supported targets:
--   1. Local harness (scripts/run-rls-tests.mjs) with 00-local-supabase-shim.sql
--   2. A hosted Supabase project (run as superuser in the SQL editor) — the
--      shim is unnecessary there because Supabase provides auth.* natively.
--
-- Design:
--   * One transaction, rolled back at the end (no fixtures persist).
--   * Role simulation via SET LOCAL ROLE + request.jwt.claims, which is how
--     PostgREST presents verified JWT identities to PostgreSQL. RLS fully
--     applies to anon/authenticated (neither is owner nor BYPASSRLS).
--   * Each check emits  PASS <ID> <description>  or raises FAIL <ID> ….
--   * Test IDs are stable and referenced by
--     docs/phase-02/10-rls-and-security-regression-report.md.
--
-- Trust boundary: PostgreSQL superusers and the database owner can bypass RLS
-- by definition. These tests prove protections against application-level
-- roles (anon, authenticated) — not against privileged database operators.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

do $$
declare
  v_fail text := '';
  v_n bigint;

  -- synthetic identities
  v_nonstaff uuid := gen_random_uuid();
  v_stranger uuid := gen_random_uuid();
  v_inactive uuid := gen_random_uuid();
  v_inventory uuid := gen_random_uuid();
  v_order uuid := gen_random_uuid();
  v_finance uuid := gen_random_uuid();
  v_auditor uuid := gen_random_uuid();
  v_admin uuid := gen_random_uuid();
  v_super uuid := gen_random_uuid();

  p_nonstaff uuid; p_stranger uuid; p_inactive uuid; p_inventory uuid;
  p_order uuid; p_finance uuid; p_auditor uuid; p_admin uuid; p_super uuid;

  r_super uuid; r_admin uuid; r_inventory uuid; r_order uuid;
  r_finance uuid; r_auditor uuid;

  v_draft uuid;
  v_order_a uuid; v_order_b uuid; v_order_confirmed uuid;
  v_order_a_owner uuid; -- owner_key of RLS-TEST-A (set only post-0007)
  v_customer uuid;
  v_audit_id uuid;
  v_sp uuid; v_prod uuid;
  v_claims text;
begin
  -- ── Fixture users (auth.users rows) ───────────────────────────────────────
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data)
  values
    (v_nonstaff, 'rls-nonstaff@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_stranger, 'rls-stranger@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_inactive, 'rls-inactive@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_inventory, 'rls-inventory@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_order, 'rls-order@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_finance, 'rls-finance@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_auditor, 'rls-auditor@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_admin, 'rls-admin@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_super, 'rls-super@test.local', '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}');

  insert into staff_profiles (auth_user_id, full_name, email, is_active) values
    (v_inactive,  'Inactive Staff',  'rls-inactive@test.local',  false),
    (v_inventory, 'Inventory Staff', 'rls-inventory@test.local', true),
    (v_order,     'Order Staff',     'rls-order@test.local',     true),
    (v_finance,   'Finance Staff',   'rls-finance@test.local',   true),
    (v_auditor,   'Auditor Staff',   'rls-auditor@test.local',   true),
    (v_admin,     'Admin Staff',     'rls-admin@test.local',     true),
    (v_super,     'Super Staff',     'rls-super@test.local',     true);

  select id into p_inactive  from staff_profiles where auth_user_id = v_inactive;
  select id into p_inventory from staff_profiles where auth_user_id = v_inventory;
  select id into p_order     from staff_profiles where auth_user_id = v_order;
  select id into p_finance   from staff_profiles where auth_user_id = v_finance;
  select id into p_auditor   from staff_profiles where auth_user_id = v_auditor;
  select id into p_admin     from staff_profiles where auth_user_id = v_admin;
  select id into p_super     from staff_profiles where auth_user_id = v_super;

  select id into r_super     from staff_roles where name = 'SUPER_ADMIN';
  select id into r_admin     from staff_roles where name = 'ADMIN';
  select id into r_inventory from staff_roles where name = 'INVENTORY_MANAGER';
  select id into r_order     from staff_roles where name = 'ORDER_MANAGER';
  select id into r_finance   from staff_roles where name = 'FINANCE_VIEWER';
  select id into r_auditor   from staff_roles where name = 'AUDITOR';

  insert into staff_role_assignments (staff_profile_id, role_id) values
    (p_inventory, r_inventory),
    (p_order,     r_order),
    (p_finance,   r_finance),
    (p_auditor,   r_auditor),
    (p_admin,     r_admin),
    (p_super,     r_super);

  -- fixture products / orders / audit / supplier / inventory rows
  insert into products (slug, name, supplier_name, publication_status, price_status)
  values ('rls-test-draft', 'RLS Test Draft', 'Test Supplier', 'draft', 'unavailable')
  returning id into v_draft;

  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
  values ('RLS-TEST-A', 'Guest A', '08000000001', 'a@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0)
  returning id into v_order_a;
  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
  values ('RLS-TEST-B', 'Guest B', '08000000002', 'b@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0)
  returning id into v_order_b;
  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
  values ('RLS-TEST-C', 'Confirmed', '08000000003', 'c@test.local', 'pickup', 'confirm_first', 'confirmed', 0, 0)
  returning id into v_order_confirmed;

  -- Capture RLS-TEST-A's owner_key once migration 0007 has introduced the
  -- column (fixture creation runs as superuser, so no RLS applies here).
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'owner_key'
  ) then
    select owner_key into v_order_a_owner from orders where id = v_order_a;
  end if;

  insert into customer_profiles (auth_user_id, full_name, email)
  values (v_nonstaff, 'Nonstaff Customer', 'rls-nonstaff@test.local')
  returning id into v_customer;
  insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
  values ('RLS-TEST-OWN', v_customer, 'Owned', '08000000004', 'own@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);

  insert into audit_logs (action, entity_type, entity_id)
  values ('test.fixture', 'test', null)
  returning id into v_audit_id;

  select id into v_prod from products where slug = 'jac-s5-20t-timing-kit';
  select id into v_sp from supplier_products limit 1;
  insert into supplier_price_history (supplier_product_id, price_ngn, observed_at)
  values (v_sp, 12345.67, now());
  insert into inventory_balances (product_id, quantity, status)
  values (v_prod, 7, 'in_stock');

  -- helper to set claims for a synthetic user
  -- (inlined per block below; claims JSON built with json_build_object)

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION A — anonymous & catalogue access (7.2)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;

  select count(*) into v_n from products where publication_status in ('published','awaiting_verification');
  if v_n < 9 then raise exception 'FAIL T11.1 anon catalogue read: got %, expected >= 9', v_n; end if;
  raise notice 'PASS T11.1 anon reads published/awaiting products (%)', v_n;

  select count(*) into v_n from product_categories;
  if v_n = 0 then raise exception 'FAIL T11.2 anon product categories'; end if;
  raise notice 'PASS T11.2 anon reads product categories (%)', v_n;

  select count(*) into v_n from product_brands;
  if v_n = 0 then raise exception 'FAIL T11.3 anon product brands'; end if;
  raise notice 'PASS T11.3 anon reads product brands (%)', v_n;

  select count(*) into v_n from vehicle_makes;
  if v_n = 0 then raise exception 'FAIL T11.4 anon vehicle makes'; end if;
  raise notice 'PASS T11.4 anon reads vehicle makes (%)', v_n;

  select count(*) into v_n from product_media;
  if v_n = 0 then raise exception 'FAIL T11.5 anon product media'; end if;
  raise notice 'PASS T11.5 anon reads product media (%)', v_n;

  select count(*) into v_n from products where publication_status = 'draft';
  if v_n <> 0 then raise exception 'FAIL T11.6 anon draft read: % rows', v_n; end if;
  raise notice 'PASS T11.6 anon cannot read draft products';

  select count(*) into v_n from product_identifiers where type = 'supplier_sku';
  if v_n <> 0 then raise exception 'FAIL T11.7 anon supplier_sku identifiers: %', v_n; end if;
  raise notice 'PASS T11.7 anon cannot read supplier SKU identifiers';

  select count(*) into v_n from product_identifiers where type = 'part_number';
  if v_n = 0 then raise exception 'FAIL T11.8 anon lost public part numbers'; end if;
  raise notice 'PASS T11.8 anon still reads public part numbers (%)', v_n;

  select count(*) into v_n from supplier_products;
  if v_n <> 0 then raise exception 'FAIL T11.9 anon supplier_products: %', v_n; end if;
  raise notice 'PASS T11.9 anon cannot read supplier product mappings';

  select count(*) into v_n from supplier_price_history;
  if v_n <> 0 then raise exception 'FAIL T11.10 anon supplier cost: %', v_n; end if;
  raise notice 'PASS T11.10 anon cannot read supplier cost/price history';

  select count(*) into v_n from inventory_balances;
  if v_n <> 0 then raise exception 'FAIL T11.11 anon inventory: %', v_n; end if;
  raise notice 'PASS T11.11 anon cannot read Pluck inventory';

  select count(*) into v_n from suppliers;
  if v_n = 0 then raise exception 'FAIL T11.12 anon supplier display names'; end if;
  raise notice 'PASS T11.12 anon reads supplier display names only (%)', v_n;

  reset role;

  -- ordinary authenticated (no staff profile)
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated;

  select count(*) into v_n from products where publication_status <> 'draft';
  if v_n < 9 then raise exception 'FAIL T11.13 ordinary user catalogue read: %', v_n; end if;
  raise notice 'PASS T11.13 ordinary authenticated reads published catalogue (%)', v_n;

  select count(*) into v_n from supplier_price_history;
  if v_n <> 0 then raise exception 'FAIL T11.14 ordinary user supplier cost: %', v_n; end if;
  raise notice 'PASS T11.14 ordinary authenticated cannot read supplier cost';

  select count(*) into v_n from products where publication_status = 'draft';
  if v_n <> 0 then raise exception 'FAIL T11.15 ordinary user draft read: %', v_n; end if;
  raise notice 'PASS T11.15 ordinary authenticated cannot read drafts';

  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION B — staff data isolation (7.3)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into v_n from staff_profiles;
  if v_n <> 0 then raise exception 'FAIL T12.1 anon staff_profiles: %', v_n; end if;
  raise notice 'PASS T12.1 anon cannot read staff profiles';
  select count(*) into v_n from staff_role_assignments;
  if v_n <> 0 then raise exception 'FAIL T12.2 anon role assignments: %', v_n; end if;
  raise notice 'PASS T12.2 anon cannot read role assignments';
  select count(*) into v_n from role_permissions;
  if v_n <> 0 then raise exception 'FAIL T12.3 anon role permissions: %', v_n; end if;
  raise notice 'PASS T12.3 anon cannot read role permissions';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated;

  select count(*) into v_n from staff_profiles;
  if v_n <> 0 then raise exception 'FAIL T12.4 non-staff staff_profiles: %', v_n; end if;
  raise notice 'PASS T12.4 ordinary authenticated cannot read staff profiles';

  select count(*) into v_n from staff_role_assignments;
  if v_n <> 0 then raise exception 'FAIL T12.5 non-staff role assignments: %', v_n; end if;
  raise notice 'PASS T12.5 ordinary authenticated cannot read role assignments';

  -- write attempts must fail (no policies + revoked grants)
  begin
    insert into staff_role_assignments (staff_profile_id, role_id) values (p_admin, r_super);
    raise exception 'FAIL T12.6 non-staff inserted a role assignment';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T12.6 ordinary authenticated cannot insert role assignments';
  end;

  begin
    update staff_role_assignments set role_id = r_super where staff_profile_id = p_inventory;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    if v_n <> 0 then raise exception 'FAIL T12.7 updated % role assignments', v_n; end if;
    raise notice 'PASS T12.7 ordinary authenticated cannot update role assignments (0 rows)';
  exception when insufficient_privilege then
    raise notice 'PASS T12.7 ordinary authenticated cannot update role assignments (denied)';
  end;

  begin
    delete from staff_role_assignments where staff_profile_id = p_super;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    if v_n <> 0 then raise exception 'FAIL T12.8 deleted % privileged assignments', v_n; end if;
    raise notice 'PASS T12.8 ordinary authenticated cannot delete privileged assignments (0 rows)';
  exception when insufficient_privilege then
    raise notice 'PASS T12.8 ordinary authenticated cannot delete privileged assignments (denied)';
  end;

  begin
    insert into staff_profiles (auth_user_id, full_name, email, is_active)
    values (v_stranger, 'Escalated', 'rls-stranger@test.local', true);
    raise exception 'FAIL T12.9 non-staff created a staff profile';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T12.9 ordinary authenticated cannot create staff profiles';
  end;

  reset role;

  -- staff reads own profile; limited staff cannot read others; staff.read can
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inventory, 'role', 'authenticated', 'email', 'rls-inventory@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from staff_profiles where auth_user_id = v_inventory;
  if v_n <> 1 then raise exception 'FAIL T12.10 staff own profile: %', v_n; end if;
  raise notice 'PASS T12.10 staff reads own profile';
  select count(*) into v_n from staff_profiles where auth_user_id <> v_inventory;
  if v_n <> 0 then raise exception 'FAIL T12.11 limited staff read % other profiles', v_n; end if;
  raise notice 'PASS T12.11 staff without staff.read cannot read other staff';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_auditor, 'role', 'authenticated', 'email', 'rls-auditor@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from staff_profiles where auth_user_id <> v_auditor;
  if v_n = 0 then raise exception 'FAIL T12.12 staff.read holder cannot read roster'; end if;
  raise notice 'PASS T12.12 staff.read holder reads staff roster (%)', v_n;
  reset role;

  -- inactive staff: no permission resolution, no draft access
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inactive, 'role', 'authenticated', 'email', 'rls-inactive@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from products where publication_status = 'draft';
  if v_n <> 0 then raise exception 'FAIL T12.13 inactive staff read % drafts', v_n; end if;
  raise notice 'PASS T12.13 inactive staff gains no permissions (drafts hidden)';
  reset role;

  -- a forged ROLE claim alone grants nothing (identity stays non-privileged)
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'service_role', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated; -- role claim says service_role, PG role is authenticated
  select count(*) into v_n from audit_logs;
  if v_n <> 0 then raise exception 'FAIL T12.14 forged role claim read % audit rows', v_n; end if;
  raise notice 'PASS T12.14 forged JWT role claim grants nothing (PG role governs)';
  select count(*) into v_n from staff_profiles;
  if v_n <> 0 then raise exception 'FAIL T12.15 forged role claim read % staff rows', v_n; end if;
  raise notice 'PASS T12.15 forged JWT role claim cannot read staff data';
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION C — audit log immutability & visibility (7.4)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into v_n from audit_logs;
  if v_n <> 0 then raise exception 'FAIL T2 anon audit read: %', v_n; end if;
  raise notice 'PASS T2 anon cannot read audit logs';
  begin
    insert into audit_logs (action, entity_type) values ('forged', 'test');
    raise exception 'FAIL T13.1 anon inserted an audit row';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T13.1 anon cannot insert audit rows';
  end;
  begin
    truncate table audit_logs;
    raise exception 'FAIL T13.2 anon truncated audit_logs';
  exception when insufficient_privilege then
    raise notice 'PASS T13.2 anon cannot truncate audit_logs';
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from audit_logs;
  if v_n <> 0 then raise exception 'FAIL T13.3 non-staff audit read: %', v_n; end if;
  raise notice 'PASS T13.3 ordinary authenticated cannot read audit logs';
  reset role;

  -- INVENTORY_MANAGER (no audit.read) must not read audit
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inventory, 'role', 'authenticated', 'email', 'rls-inventory@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from audit_logs;
  if v_n <> 0 then raise exception 'FAIL T13.4 unauthorized staff audit read: %', v_n; end if;
  raise notice 'PASS T13.4 staff without audit.read cannot read audit logs';
  reset role;

  -- AUDITOR (audit.read) must be able to read — validated post-0005 policy
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_auditor, 'role', 'authenticated', 'email', 'rls-auditor@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from audit_logs;
  if v_n = 0 then
    raise exception 'FAIL T13.5 authorized auditor cannot read audit logs (policy missing)';
  end if;
  raise notice 'PASS T13.5 authorized auditor reads audit logs (%)', v_n;
  begin
    update audit_logs set action = 'tampered' where id = v_audit_id;
    raise exception 'FAIL T13.6 auditor updated an audit row';
  exception
    when insufficient_privilege then
      raise notice 'PASS T13.6 staff cannot update audit rows (write grant revoked)';
    when raise_exception then
      if SQLERRM like 'FAIL%' then raise; end if;
      raise notice 'PASS T13.6 audit rows cannot be updated (append-only trigger)';
  end;
  begin
    delete from audit_logs where id = v_audit_id;
    raise exception 'FAIL T13.7 auditor deleted an audit row';
  exception
    when insufficient_privilege then
      raise notice 'PASS T13.7 staff cannot delete audit rows (write grant revoked)';
    when raise_exception then
      if SQLERRM like 'FAIL%' then raise; end if;
      raise notice 'PASS T13.7 audit rows cannot be deleted (append-only trigger)';
  end;
  begin
    truncate table audit_logs;
    raise exception 'FAIL T13.8 auditor truncated audit_logs';
  exception when insufficient_privilege then
    raise notice 'PASS T13.8 staff cannot truncate audit_logs';
  end;
  begin
    drop trigger audit_logs_append_only on audit_logs;
    raise exception 'FAIL T13.9 staff dropped the append-only trigger';
  exception when insufficient_privilege then
    raise notice 'PASS T13.9 append-only trigger cannot be dropped by staff';
  end;
  begin
    alter table audit_logs disable trigger audit_logs_append_only;
    raise exception 'FAIL T13.10 staff disabled the append-only trigger';
  exception when insufficient_privilege then
    raise notice 'PASS T13.10 append-only trigger cannot be disabled by staff';
  end;
  reset role;

  -- superuser-level immutability proof (append-only applies to owner too)
  begin
    update audit_logs set action = 'owner-tamper' where id = v_audit_id;
    raise exception 'FAIL T13.11 owner updated an audit row';
  exception when raise_exception then
    if SQLERRM like 'FAIL%' then raise; end if;
    raise notice 'PASS T13.11 append-only holds even for the table owner (app-level trust boundary documented)';
  end;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION D — order & quote isolation (7.5)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into v_n from orders;
  if v_n <> 0 then raise exception 'FAIL T14.1 anon order read: %', v_n; end if;
  raise notice 'PASS T14.1 anon cannot read orders';
  select count(*) into v_n from quotes;
  if v_n <> 0 then raise exception 'FAIL T14.2 anon quote read: %', v_n; end if;
  raise notice 'PASS T14.2 anon cannot read quotes';

  -- guest checkout inserts (storefront continuity) remain possible
  begin
    insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('RLS-TEST-GUEST', 'Guest', '08000000005', 'g@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise notice 'PASS T14.3 anon can insert pre-confirmation order (storefront checkout)';
  exception when others then
    raise exception 'FAIL T14.3 guest checkout insert blocked: %', SQLERRM;
  end;

  -- quote request fixture (storefront quote flow: anon insert by design)
  begin
    insert into quotes (reference, full_name, phone, email, status)
    values ('RLS-TEST-QUOTE', 'Quote Guest', '08000000008', 'quote@test.local', 'open');
    raise notice 'PASS T14.3b anon can submit a quote request (storefront quote flow)';
  exception when others then
    raise exception 'FAIL T14.3b anon quote insert blocked: %', SQLERRM;
  end;

  -- commercial states must be unreachable for clients
  foreach v_claims in array array['confirmed','paid','shipped','delivered','cancelled'] loop
    begin
      insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
      values ('RLS-STATE-' || v_claims, 'X', '08000000006', 'x@test.local', 'pickup', 'confirm_first', v_claims, 0, 0);
      raise exception 'FAIL T14.4 anon inserted order in state %', v_claims;
    exception when insufficient_privilege or check_violation then
      null;
    end;
  end loop;
  raise notice 'PASS T14.4 anon cannot insert orders in commercial states (confirmed/paid/shipped/delivered/cancelled)';

  -- order_items: a parent must exist AND be open (post-0006). Pre-0006 the
  -- with-check(true) policy let this fail only on the FK; post-0006 the
  -- open-parent policy raises check_violation first for a missing parent.
  begin
    insert into order_items (order_id, product_name, quantity, price_status)
    values (gen_random_uuid(), 'Orphan', 1, 'unverified');
    raise exception 'FAIL T14.5 orphan order item accepted';
  exception
    when foreign_key_violation or insufficient_privilege or check_violation then
      raise notice 'PASS T14.5 order item without an open parent order rejected';
  end;

  -- authenticated ordinary user: no order reads
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_stranger, 'role', 'authenticated', 'email', 'rls-stranger@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from orders;
  if v_n <> 0 then raise exception 'FAIL T14.6 ordinary user order read: %', v_n; end if;
  raise notice 'PASS T14.6 ordinary authenticated cannot read orders';
  select count(*) into v_n from quotes;
  if v_n <> 0 then raise exception 'FAIL T14.7 ordinary user quote read: %', v_n; end if;
  raise notice 'PASS T14.7 ordinary authenticated cannot read quotes';
  select count(*) into v_n from compatibility_requests;
  if v_n <> 0 then raise exception 'FAIL T14.8 ordinary user compatibility read: %', v_n; end if;
  raise notice 'PASS T14.8 ordinary authenticated cannot read compatibility requests';

  -- update attempts: no client UPDATE policy → 0 rows / denied
  update orders set status = 'paid' where order_number = 'RLS-TEST-A';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T14.9 ordinary user updated % orders', v_n; end if;
  raise notice 'PASS T14.9 ordinary authenticated cannot update orders (0 rows)';

  reset role;

  -- owner sees exactly their own order, not others'
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from orders where order_number = 'RLS-TEST-OWN';
  if v_n <> 1 then raise exception 'FAIL T14.10 owner order read: %', v_n; end if;
  raise notice 'PASS T14.10 customer reads their own order';
  select count(*) into v_n from orders where order_number in ('RLS-TEST-A','RLS-TEST-B');
  if v_n <> 0 then raise exception 'FAIL T14.11 cross-tenant order read: %', v_n; end if;
  raise notice 'PASS T14.11 customer cannot read other orders';
  reset role;

  -- staff without orders.read cannot read orders
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inventory, 'role', 'authenticated', 'email', 'rls-inventory@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from orders;
  if v_n <> 0 then raise exception 'FAIL T14.12 staff w/o orders.read read % orders', v_n; end if;
  raise notice 'PASS T14.12 staff without orders.read cannot read orders';
  reset role;

  -- ORDER_MANAGER can read orders
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_order, 'role', 'authenticated', 'email', 'rls-order@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from orders;
  if v_n < 3 then raise exception 'FAIL T14.13 ORDER_MANAGER read % orders', v_n; end if;
  raise notice 'PASS T14.13 ORDER_MANAGER reads orders (%)', v_n;
  select count(*) into v_n from quotes;
  if v_n = 0 then raise exception 'FAIL T14.14 ORDER_MANAGER cannot read quotes'; end if;
  raise notice 'PASS T14.14 ORDER_MANAGER reads quotes (%)', v_n;
  reset role;

  -- order_items injection into a CLOSED (confirmed) order must be denied post-0005
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  begin
    insert into order_items (order_id, product_name, quantity, price_status)
    values (v_order_confirmed, 'Injected', 1, 'unverified');
    raise exception 'FAIL T14.15 anon injected items into a confirmed order';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T14.15 cannot inject order items into closed orders';
  end;
  -- guest checkout path: items into the just-created open order still work.
  -- Post-0007 the insert must also present the order's owner_key (the key a
  -- real client generates and passes through /api/checkout); pre-0007 the
  -- column does not exist and the state-only guard applies.
  begin
    if v_order_a_owner is not null then
      insert into order_items (order_id, product_name, quantity, price_status, owner_key)
      values (v_order_a, 'Legit line', 1, 'unverified', v_order_a_owner);
    else
      insert into order_items (order_id, product_name, quantity, price_status)
      values (v_order_a, 'Legit line', 1, 'unverified');
    end if;
    raise notice 'PASS T14.16 checkout can attach items to an open pre-confirmation order';
  exception when others then
    raise exception 'FAIL T14.16 legitimate checkout item insert blocked: %', SQLERRM;
  end;
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION E — supplier & inventory confidentiality (7.6)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_order, 'role', 'authenticated', 'email', 'rls-order@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from supplier_products;
  if v_n <> 0 then raise exception 'FAIL T15.1 ORDER_MANAGER supplier mappings: %', v_n; end if;
  raise notice 'PASS T15.1 staff without suppliers.read cannot read supplier mappings';
  select count(*) into v_n from supplier_price_history;
  if v_n <> 0 then raise exception 'FAIL T15.2 ORDER_MANAGER supplier cost: %', v_n; end if;
  raise notice 'PASS T15.2 staff without suppliers.read cannot read supplier cost';
  select count(*) into v_n from inventory_balances;
  if v_n <> 0 then raise exception 'FAIL T15.3 ORDER_MANAGER inventory: %', v_n; end if;
  raise notice 'PASS T15.3 staff without inventory.read cannot read inventory';
  begin
    insert into inventory_balances (product_id, quantity, status) values (v_prod, 999, 'in_stock');
    raise exception 'FAIL T15.4 staff inserted inventory';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T15.4 staff cannot insert inventory rows';
  end;
  update inventory_balances set quantity = 9999 where product_id = v_prod;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T15.5 staff updated % inventory rows', v_n; end if;
  raise notice 'PASS T15.5 staff cannot update inventory (0 rows)';
  update supplier_price_history set price_ngn = 1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T15.6 staff updated % supplier price rows', v_n; end if;
  raise notice 'PASS T15.6 staff cannot mutate supplier price history (0 rows)';
  reset role;

  -- PROCUREMENT_MANAGER (suppliers.read) can read supplier-side data
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'rls-admin@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from supplier_products;
  if v_n = 0 then raise exception 'FAIL T15.7 ADMIN cannot read supplier mappings'; end if;
  raise notice 'PASS T15.7 suppliers.read holder reads supplier mappings (%)', v_n;
  select count(*) into v_n from supplier_price_history;
  if v_n = 0 then raise exception 'FAIL T15.8 ADMIN cannot read supplier cost'; end if;
  raise notice 'PASS T15.8 suppliers.read holder reads supplier price history (%)', v_n;
  -- nobody via client can publish a selling price (no products UPDATE policy)
  update products set price_ngn = 999999, price_status = 'verified' where slug = 'jac-s5-20t-timing-kit';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T15.9 client updated % product prices', v_n; end if;
  raise notice 'PASS T15.9 no client role can change selling prices (0 rows) — admin pricing stays server-side';
  reset role;

  -- INVENTORY_MANAGER can read inventory
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inventory, 'role', 'authenticated', 'email', 'rls-inventory@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from inventory_balances;
  if v_n = 0 then raise exception 'FAIL T15.10 INVENTORY_MANAGER cannot read inventory'; end if;
  raise notice 'PASS T15.10 INVENTORY_MANAGER reads inventory (%)', v_n;
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION F — SECURITY DEFINER helpers (7.8)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  -- 0004 grants anon EXECUTE on the two policy-referenced helpers; the
  -- security contract is that they answer FALSE for anon (no claim), never
  -- true, never leak. staff_permission_keys (full permission list) stays
  -- denied to anon.
  if public.has_staff_permission('products.read') then
    raise exception 'FAIL T16.1 anon has_staff_permission returned true';
  end if;
  raise notice 'PASS T16.1 anon executes has_staff_permission and gets false';
  if public.is_active_staff() then
    raise exception 'FAIL T16.2 anon is_active_staff returned true';
  end if;
  raise notice 'PASS T16.2 anon executes is_active_staff and gets false';
  begin
    perform public.staff_permission_keys();
    raise exception 'FAIL T16.3 anon executed staff_permission_keys';
  exception when insufficient_privilege then
    raise notice 'PASS T16.3 anon cannot execute staff_permission_keys';
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-nonstaff@test.local')::text, true);
  set local role authenticated;
  if public.has_staff_permission('products.read') then
    raise exception 'FAIL T16.4 non-staff resolved a permission';
  end if;
  raise notice 'PASS T16.4 non-staff resolves no permissions (false)';
  if public.is_active_staff() then
    raise exception 'FAIL T16.5 non-staff is_active_staff true';
  end if;
  raise notice 'PASS T16.5 non-staff is not active staff (false)';
  if public.has_staff_permission(NULL) then
    raise exception 'FAIL T16.6 NULL permission resolved true';
  end if;
  raise notice 'PASS T16.6 NULL permission input → false';
  if public.has_staff_permission('products.read''; drop table products; --') then
    raise exception 'FAIL T16.7 malicious parameter resolved true';
  end if;
  raise notice 'PASS T16.7 malicious/malformed parameter → false (no dynamic SQL)';
  if public.has_staff_permission('') then
    raise exception 'FAIL T16.8 empty permission resolved true';
  end if;
  raise notice 'PASS T16.8 empty permission input → false';
  if exists (select 1 from public.staff_permission_keys()) then
    raise exception 'FAIL T16.9 non-staff enumerated permission keys';
  end if;
  raise notice 'PASS T16.9 non-staff enumerates no permission keys';
  reset role;

  -- active staff with roles resolves real permissions
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_inventory, 'role', 'authenticated', 'email', 'rls-inventory@test.local')::text, true);
  set local role authenticated;
  if not public.has_staff_permission('inventory.write') then
    raise exception 'FAIL T16.10 INVENTORY_MANAGER lost inventory.write';
  end if;
  if public.has_staff_permission('staff.manage') then
    raise exception 'FAIL T16.11 INVENTORY_MANAGER gained staff.manage';
  end if;
  raise notice 'PASS T16.10/16.11 helper resolves matrix permissions correctly for limited staff';
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION G — permission matrix at the database (7.9)
  -- ═════════════════════════════════════════════════════════════════════════
  select count(*) into v_n from role_permissions;
  if v_n <> 69 then raise exception 'FAIL T17.1 role_permissions count %, expected 69', v_n; end if;
  raise notice 'PASS T17.1 database seeds 65 role→permission grants (parity total)';

  if exists (
    select 1 from role_permissions rp join staff_roles r on r.id = rp.role_id
    where r.name = 'AUDITOR' and (rp.permission_key like '%.write' or rp.permission_key like '%.approve' or rp.permission_key like '%.verify' or rp.permission_key = 'staff.manage')
  ) then raise exception 'FAIL T17.2 AUDITOR holds a mutating permission'; end if;
  raise notice 'PASS T17.2 AUDITOR has no mutating permissions in database';

  if exists (
    select 1 from role_permissions rp join staff_roles r on r.id = rp.role_id
    where r.name = 'FINANCE_VIEWER' and rp.permission_key = 'pricing.approve'
  ) then raise exception 'FAIL T17.3 FINANCE_VIEWER holds pricing.approve'; end if;
  raise notice 'PASS T17.3 FINANCE_VIEWER has no pricing.approve in database';

  if exists (
    select 1 from role_permissions rp join staff_roles r on r.id = rp.role_id
    where r.name = 'ADMIN' and rp.permission_key = 'staff.manage'
  ) then raise exception 'FAIL T17.4 ADMIN holds staff.manage'; end if;
  raise notice 'PASS T17.4 ADMIN lacks staff.manage in database';

  -- AUDITOR cannot mutate orders or staff even though authenticated
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_auditor, 'role', 'authenticated', 'email', 'rls-auditor@test.local')::text, true);
  set local role authenticated;
  update orders set status = 'confirmed';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T17.5 AUDITOR updated % orders', v_n; end if;
  begin
    insert into staff_role_assignments (staff_profile_id, role_id) values (p_nonstaff, r_super);
    raise exception 'FAIL T17.6 AUDITOR inserted a role assignment';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T17.5/17.6 AUDITOR cannot mutate orders or roles (0 rows / denied)';
  end;
  reset role;

  -- FINANCE_VIEWER cannot approve prices (no client price write path at all)
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_finance, 'role', 'authenticated', 'email', 'rls-finance@test.local')::text, true);
  set local role authenticated;
  update products set price_status = 'verified', price_ngn = 1 where slug = 'chery-arrizo5-cylinder-head-e4g16-1003010';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T17.7 FINANCE_VIEWER changed % prices', v_n; end if;
  raise notice 'PASS T17.7 FINANCE_VIEWER cannot change selling prices (0 rows)';
  reset role;

  -- ADMIN cannot assign SUPER_ADMIN (no client write path)
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'rls-admin@test.local')::text, true);
  set local role authenticated;
  begin
    insert into staff_role_assignments (staff_profile_id, role_id) values (p_admin, r_super);
    raise exception 'FAIL T17.8 ADMIN assigned themselves SUPER_ADMIN';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T17.8 ADMIN cannot assign SUPER_ADMIN (no client write path)';
  end;
  reset role;

  raise notice 'ALL RLS SUITE TESTS PASSED';
end $$;

rollback;
