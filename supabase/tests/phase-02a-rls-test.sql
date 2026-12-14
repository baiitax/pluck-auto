-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — Phase 02A database/RLS acceptance tests
--
-- STATUS: NOT EXECUTED in the Phase 02A build environment (no Supabase
-- instance is attached to this workspace). Run this script against a
-- provisioned project after applying migrations 0001–0003:
--
--   psql "$SUPABASE_DB_URL" -f supabase/tests/phase-02a-rls-test.sql
--
-- The script is written as plain PL/pgSQL DO blocks that RAISE on failure, so
-- a clean run prints "ALL RLS TESTS PASSED". It uses set_config(..., true)
-- local transactions to simulate roles:
--   * anon       — public storefront role
--   * authenticated — any signed-in user (non-staff unless stated)
--   * service_role  — trusted server processes (bypasses RLS)
--
-- Each test that needs a user id creates a throwaway auth.users row and
-- removes it afterwards. Run as a superuser/service role.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

do $$
declare
  v_fail text := '';
  v_staff_user uuid;
  v_staff_profile uuid;
  v_role_super uuid;
  v_auditor_profile uuid;
  v_auditor_user uuid;
  v_n count;
  v_product uuid;
begin
  -- ── Helpers: throwaway users ──────────────────────────────────────────────
  v_staff_user := gen_random_uuid();
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_staff_user, 'rls-test-staff@example.com', crypt('test-password-123', gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', '{}', now(), now());

  v_auditor_user := gen_random_uuid();
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_auditor_user, 'rls-test-auditor@example.com', crypt('test-password-123', gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', '{}', now(), now());

  insert into staff_profiles (auth_user_id, full_name, email, is_active)
  values (v_staff_user, 'RLS Test Staff', 'rls-test-staff@example.com', true)
  returning id into v_staff_profile;

  insert into staff_profiles (auth_user_id, full_name, email, is_active)
  values (v_auditor_user, 'RLS Test Auditor', 'rls-test-auditor@example.com', true)
  returning id into v_auditor_profile;

  select id into v_role_super from staff_roles where name = 'SUPER_ADMIN';
  insert into staff_role_assignments (staff_profile_id, role_id)
  values (v_staff_profile, v_role_super);

  declare
    v_role_auditor uuid;
  begin
    select id into v_role_auditor from staff_roles where name = 'AUDITOR';
    insert into staff_role_assignments (staff_profile_id, role_id)
    values (v_auditor_profile, v_role_auditor);
  end;

  -- ── T1: anonymous users cannot read staff records ─────────────────────────
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into v_n from staff_profiles;
  if v_n <> 0 then
    raise exception 'T1 FAIL: anon read % staff_profiles rows', v_n;
  end if;
  select count(*) into v_n from staff_role_assignments;
  if v_n <> 0 then
    raise exception 'T1 FAIL: anon read % staff_role_assignments rows', v_n;
  end if;
  select count(*) into v_n from role_permissions;
  if v_n <> 0 then
    raise exception 'T1 FAIL: anon read % role_permissions rows', v_n;
  end if;
  reset role;

  -- ── T2: anonymous users cannot read audit records ─────────────────────────
  set local role anon;
  select count(*) into v_n from audit_logs;
  if v_n <> 0 then
    raise exception 'T2 FAIL: anon read % audit_logs rows', v_n;
  end if;
  reset role;

  -- ── T3: authenticated non-staff cannot read staff roster or audit ─────────
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_auditor_user, 'role', 'authenticated', 'email', 'rls-test-auditor@example.com')::text, true);
  -- (auditor IS staff — use a fresh non-staff user for this test)
  declare
    v_nonstaff uuid := gen_random_uuid();
  begin
    insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values (v_nonstaff, 'rls-test-nonstaff@example.com', crypt('test-password-123', gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now());
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_nonstaff, 'role', 'authenticated', 'email', 'rls-test-nonstaff@example.com')::text, true);
    set local role authenticated;
    select count(*) into v_n from staff_profiles;
    if v_n <> 0 then
      raise exception 'T3 FAIL: non-staff authenticated read % staff_profiles rows', v_n;
    end if;
    select count(*) into v_n from audit_logs;
    if v_n <> 0 then
      raise exception 'T3 FAIL: non-staff authenticated read % audit_logs rows', v_n;
    end if;
    -- non-staff must not be able to insert a staff_role_assignment (no write path)
    begin
      insert into staff_role_assignments (staff_profile_id, role_id)
      values (v_staff_profile, v_role_super);
      raise exception 'T3 FAIL: non-staff inserted a role assignment';
    exception when insufficient_privilege or check_violation or insufficient_resources then
      null; -- expected: RLS/grant denial
    end;
    reset role;
    delete from auth.users where id = v_nonstaff;
  end;

  -- ── T4: staff without products.read cannot read draft products ────────────
  -- (SUPER_ADMIN holds products.read; AUDITOR also holds products.read, so a
  --  draft-reading check for a role WITHOUT products.read uses anon instead.)
  set local role anon;
  select count(*) into v_n from products where publication_status = 'draft';
  -- anon may see zero drafts (none exist in seed) — assert policy works by
  -- inserting a draft as service role first.
  reset role;

  insert into products (slug, name, supplier_name, publication_status, price_status)
  values ('rls-test-draft', 'RLS Test Draft', 'Test Supplier', 'draft', 'unavailable')
  returning id into v_product;

  set local role anon;
  select count(*) into v_n from products where slug = 'rls-test-draft';
  if v_n <> 0 then
    raise exception 'T4 FAIL: anon can read a draft product';
  end if;
  reset role;

  -- staff with products.read CAN read the draft
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_staff_user, 'role', 'authenticated', 'email', 'rls-test-staff@example.com')::text, true);
  set local role authenticated;
  select count(*) into v_n from products where slug = 'rls-test-draft';
  if v_n <> 1 then
    raise exception 'T4 FAIL: staff with products.read cannot read draft (got %)', v_n;
  end if;

  -- ── T5: supplier SKU identifiers hidden from public, visible to staff ─────
  reset role;
  set local role anon;
  select count(*) into v_n from product_identifiers where type = 'supplier_sku';
  if v_n <> 0 then
    raise exception 'T5 FAIL: anon read % supplier_sku identifiers', v_n;
  end if;
  select count(*) into v_n from product_identifiers where type = 'part_number';
  if v_n = 0 then
    raise exception 'T5 FAIL: anon lost public part_number identifiers (storefront regression)';
  end if;
  reset role;

  -- ── T6: inventory balances are staff-only ─────────────────────────────────
  set local role anon;
  select count(*) into v_n from inventory_balances;
  if v_n <> 0 then
    raise exception 'T6 FAIL: anon read % inventory rows', v_n;
  end if;
  reset role;

  -- ── T7: supplier cost/side tables stay internal ───────────────────────────
  set local role anon;
  select count(*) into v_n from supplier_products;
  if v_n <> 0 then
    raise exception 'T7 FAIL: anon read % supplier_products rows', v_n;
  end if;
  select count(*) into v_n from supplier_price_history;
  if v_n <> 0 then
    raise exception 'T7 FAIL: anon read % supplier_price_history rows', v_n;
  end if;
  reset role;

  -- ── T8: anon cannot create an order in a commercial state ─────────────────
  set local role anon;
  begin
    insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('RLS-TEST-001', 'Test Buyer', '08000000000', 'buyer@example.com', 'pickup', 'confirm_first', 'paid', 0, 0);
    raise exception 'T8 FAIL: anon created an order in paid status';
  exception when insufficient_privilege or check_violation then
    null; -- expected
  end;
  -- pre-confirmation status is still allowed (storefront continuity)
  begin
    insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('RLS-TEST-002', 'Test Buyer', '08000000000', 'buyer@example.com', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
  exception when others then
    raise exception 'T8 FAIL: guest checkout pre-confirmation insert blocked: %', SQLERRM;
  end;
  reset role;

  -- ── T9: compatibility requests — public insert, staff-only read ───────────
  set local role anon;
  insert into compatibility_requests (make, model, part_required, contact_name, phone)
  values ('Toyota', 'Corolla', 'Brake pads', 'RLS Test', '08000000000');
  select count(*) into v_n from compatibility_requests where contact_name = 'RLS Test';
  if v_n <> 0 then
    raise exception 'T9 FAIL: anon can read compatibility requests';
  end if;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_staff_user, 'role', 'authenticated', 'email', 'rls-test-staff@example.com')::text, true);
  set local role authenticated;
  select count(*) into v_n from compatibility_requests where contact_name = 'RLS Test';
  if v_n <> 1 then
    raise exception 'T9 FAIL: staff with orders.read cannot read compatibility requests (got %)', v_n;
  end if;
  reset role;

  -- ── T10: audit_logs append-only trigger ───────────────────────────────────
  insert into audit_logs (action, entity_type, entity_id)
  values ('test.event', 'test', null);
  begin
    update audit_logs set action = 'tampered';
    raise exception 'T10 FAIL: audit_logs update was permitted';
  exception when raise_exception then
    if SQLERRM like 'T10 FAIL%' then raise; end if;
    null; -- expected append-only exception
  end;
  begin
    delete from audit_logs;
    raise exception 'T10 FAIL: audit_logs delete was permitted';
  exception when raise_exception then
    if SQLERRM like 'T10 FAIL%' then raise; end if;
    null;
  end;

  -- ── Cleanup ───────────────────────────────────────────────────────────────
  delete from products where slug = 'rls-test-draft';
  delete from compatibility_requests where contact_name = 'RLS Test';
  delete from orders where order_number in ('RLS-TEST-001', 'RLS-TEST-002');
  delete from audit_logs where action = 'test.event';
  delete from staff_profiles where id in (v_staff_profile, v_auditor_profile);
  delete from auth.users where id in (v_staff_user, v_auditor_user);

  raise notice 'ALL RLS TESTS PASSED';
end $$;

rollback;
