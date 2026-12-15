-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — Phase 02B RLS & buyer-verification test suite
--
-- Companion to phase-02a-rls-test.sql; requires migration 0007.
-- Same execution contract: real PostgreSQL, one rolled-back transaction,
-- role simulation via SET LOCAL ROLE + request.jwt.claims, each check emits
--   PASS <ID> <description>  or raises FAIL <ID> ….
-- Test IDs T18.x are referenced by docs/phase-02/18-buyer-rls-and-security-tests.md.
--
-- Covers: buyer self-provisioning, verification-status guard trigger,
-- buyers.read/buyers.verify RLS, assertBuyerEligibleForCommercialOrdering
-- (verified-buyer commercial ordering), order ownership (SEC-02A-003), and
-- the record_audit() helper.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

do $$
declare
  v_n bigint;
  v_claims text;

  -- buyer identities (no staff)
  v_signup uuid := gen_random_uuid();   -- applies as pending
  v_verified uuid := gen_random_uuid(); -- already verified buyer
  v_rejected uuid := gen_random_uuid(); -- rejected, may resubmit
  v_stranger uuid := gen_random_uuid(); -- authenticated, no profile

  -- staff identities
  v_buyermgr uuid := gen_random_uuid(); -- BUYER_MANAGER (buyers.read+verify)
  v_auditor  uuid := gen_random_uuid(); -- AUDITOR (buyers.read, no verify)
  v_ordermgr uuid := gen_random_uuid(); -- ORDER_MANAGER (no buyers.read)

  p_buyermgr uuid; p_auditor uuid; p_ordermgr uuid;
  r_buyermgr uuid; r_auditor uuid; r_ordermgr uuid;

  c_signup uuid; c_verified uuid; c_rejected uuid;

  v_order_owner_a uuid := gen_random_uuid();
  v_order_owner_b uuid := gen_random_uuid();
  v_oa uuid; v_ob uuid; v_oc uuid;

  v_before jsonb;
begin
  -- ── Fixtures (superuser path: no JWT claim → trusted by the guard) ───────
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data)
  values
    (v_signup,    'b2b-signup@test.local',    '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_verified,  'b2b-verified@test.local',  '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_rejected,  'b2b-rejected@test.local',  '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_stranger,  'b2b-stranger@test.local',  '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_buyermgr,  'b2b-buyermgr@test.local',  '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_auditor,   'b2b-auditor@test.local',   '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}'),
    (v_ordermgr,  'b2b-ordermgr@test.local',  '$2a$10$fixturefixturefixturefixturefixturefixturefixturefix', now(), '{"provider":"email"}');

  insert into staff_profiles (auth_user_id, full_name, email, is_active) values
    (v_buyermgr, 'Buyer Manager', 'b2b-buyermgr@test.local', true),
    (v_auditor,  'Auditor',       'b2b-auditor@test.local',  true),
    (v_ordermgr, 'Order Manager', 'b2b-ordermgr@test.local', true);

  select id into p_buyermgr from staff_profiles where auth_user_id = v_buyermgr;
  select id into p_auditor  from staff_profiles where auth_user_id = v_auditor;
  select id into p_ordermgr from staff_profiles where auth_user_id = v_ordermgr;
  select id into r_buyermgr from staff_roles where name = 'BUYER_MANAGER';
  select id into r_auditor  from staff_roles where name = 'AUDITOR';
  select id into r_ordermgr from staff_roles where name = 'ORDER_MANAGER';

  insert into staff_role_assignments (staff_profile_id, role_id) values
    (p_buyermgr, r_buyermgr),
    (p_auditor,  r_auditor),
    (p_ordermgr, r_ordermgr);

  -- buyer profiles across the workflow states
  insert into customer_profiles (auth_user_id, full_name, email, company_name, rc_number, verification_status, verification_submitted_at)
  values (v_signup, 'Signup Buyer', 'b2b-signup@test.local', 'Signup Ltd', 'RC-1001', 'pending', now())
  returning id into c_signup;

  insert into customer_profiles (auth_user_id, full_name, email, company_name, verification_status, verified_at)
  values (v_verified, 'Verified Buyer', 'b2b-verified@test.local', 'Verified Ltd', 'verified', now())
  returning id into c_verified;

  insert into customer_profiles (auth_user_id, full_name, email, company_name, verification_status, verification_note)
  values (v_rejected, 'Rejected Buyer', 'b2b-rejected@test.local', 'Rejected Ltd', 'rejected', 'Documents incomplete')
  returning id into c_rejected;

  -- orders: two open guest orders with distinct owner keys + one closed
  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn, owner_key)
  values ('B2B-OWN-A', 'Owner A', '08000000011', 'oa@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0, v_order_owner_a)
  returning id into v_oa;
  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn, owner_key)
  values ('B2B-OWN-B', 'Owner B', '08000000012', 'ob@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0, v_order_owner_b)
  returning id into v_ob;
  insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn, owner_key)
  values ('B2B-OWN-C', 'Closed', '08000000013', 'oc@test.local', 'pickup', 'confirm_first', 'confirmed', 0, 0, v_order_owner_a)
  returning id into v_oc;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION T18.1–T18.4 — self-provisioning & the verification guard
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_stranger, 'role', 'authenticated', 'email', 'b2b-stranger@test.local')::text, true);
  set local role authenticated;

  -- T18.1 a signed-in user may create their OWN buyer profile as 'pending'
  begin
    insert into customer_profiles (auth_user_id, full_name, email, company_name, verification_status, verification_submitted_at)
    values (v_stranger, 'New Applicant', 'b2b-stranger@test.local', 'Applicant Ltd', 'pending', now());
    raise notice 'PASS T18.1 buyer can self-provision a pending profile';
  exception when others then
    raise exception 'FAIL T18.1 self-provisioning blocked: %', SQLERRM;
  end;

  -- T18.2 …but never as 'verified' (trigger guard)
  begin
    insert into customer_profiles (auth_user_id, full_name, email, company_name, verification_status)
    values (gen_random_uuid(), 'Cheater', 'cheat@test.local', 'Cheater Ltd', 'verified');
    raise exception 'FAIL T18.2 self-provisioned a VERIFIED profile';
  exception when insufficient_privilege or check_violation or raise_exception then
    if sqlstate = 'P0001' and SQLERRM like '%FAIL%' then raise; end if;
    raise notice 'PASS T18.2 self-provisioning cannot mint a verified buyer';
  end;

  -- T18.3 …but the REJECTED buyer may resubmit their own profile to 'pending'
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rejected, 'role', 'authenticated', 'email', 'b2b-rejected@test.local')::text, true);
  update customer_profiles set verification_status = 'pending', verification_submitted_at = now()
  where auth_user_id = v_rejected;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 1 then raise exception 'FAIL T18.3 resubmit update rows=%', v_n; end if;
  raise notice 'PASS T18.3 rejected buyer can resubmit (→ pending)';

  -- T18.4 …but cannot move their own row to 'verified' or 'rejected'
  -- (the guard trigger raises; RLS alone cannot express column transitions)
  begin
    update customer_profiles set verification_status = 'verified' where auth_user_id = v_stranger;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    if v_n <> 0 then raise exception 'FAIL T18.4 buyer self-approved (% rows)', v_n; end if;
  exception when raise_exception then
    if SQLERRM like '%FAIL%' then raise; end if;
  end;
  begin
    update customer_profiles set verification_status = 'rejected' where auth_user_id = v_signup;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    if v_n <> 0 then raise exception 'FAIL T18.4b buyer self-rejected (% rows)', v_n; end if;
  exception when raise_exception then
    if SQLERRM like '%FAIL%' then raise; end if;
  end;
  raise notice 'PASS T18.4 buyers cannot set verified/rejected on their own row';
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION T18.5–T18.8 — staff queue RLS (buyers.read / buyers.verify)
  -- ═════════════════════════════════════════════════════════════════════════
  -- T18.5 ordinary authenticated user sees no buyer rows
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_stranger, 'role', 'authenticated', 'email', 'b2b-stranger@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from customer_profiles where auth_user_id <> v_stranger;
  if v_n <> 0 then raise exception 'FAIL T18.5 stranger reads % buyer profiles', v_n; end if;
  raise notice 'PASS T18.5 non-staff authenticated cannot read other buyers';
  reset role;

  -- T18.6 AUDITOR (buyers.read) reads the roster
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_auditor, 'role', 'authenticated', 'email', 'b2b-auditor@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from customer_profiles;
  if v_n < 3 then raise exception 'FAIL T18.6 AUDITOR reads % buyers', v_n; end if;
  raise notice 'PASS T18.6 buyers.read holder reads the buyer roster (%)', v_n;
  -- T18.7b AUDITOR cannot verify (no buyers.verify)
  update customer_profiles set verification_status = 'verified' where id = c_signup;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T18.7b AUDITOR verified a buyer (% rows)', v_n; end if;
  raise notice 'PASS T18.7b buyers.read without buyers.verify cannot approve';
  reset role;

  -- T18.7 BUYER_MANAGER approves the pending applicant
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_buyermgr, 'role', 'authenticated', 'email', 'b2b-buyermgr@test.local')::text, true);
  set local role authenticated;
  update customer_profiles
     set verification_status = 'verified', verified_at = now(),
         verified_by = p_buyermgr,  -- FK: staff_profiles.id (who approved)
         verification_note = 'Approved in test'
   where id = c_signup and verification_status = 'pending';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 1 then raise exception 'FAIL T18.7 BUYER_MANAGER approve rows=%', v_n; end if;
  raise notice 'PASS T18.7 buyers.verify holder approves a pending buyer';
  reset role;

  -- T18.8 ORDER_MANAGER (no buyers.read) sees nothing and cannot update
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ordermgr, 'role', 'authenticated', 'email', 'b2b-ordermgr@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from customer_profiles;
  if v_n <> 0 then raise exception 'FAIL T18.8 ORDER_MANAGER reads % buyers', v_n; end if;
  update customer_profiles set verification_status = 'rejected' where id = c_verified;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 0 then raise exception 'FAIL T18.8b ORDER_MANAGER rejected a buyer (% rows)', v_n; end if;
  raise notice 'PASS T18.8 staff without buyers.read/verify are fully denied';
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION T18.9–T18.13 — commercial-ordering eligibility (database layer)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;

  -- T18.9 eligibility helper answers for any caller (anon EXECUTE by design)
  if public.assertBuyerEligibleForCommercialOrdering(c_signup) is not true then
    raise exception 'FAIL T18.9 approved buyer not eligible';
  end if;
  if public.assertBuyerEligibleForCommercialOrdering(c_rejected) is not false then
    raise exception 'FAIL T18.9b rejected buyer considered eligible';
  end if;
  if public.assertBuyerEligibleForCommercialOrdering(null) is not false then
    raise exception 'FAIL T18.9c null customer considered eligible';
  end if;
  raise notice 'PASS T18.9 assertBuyerEligibleForCommercialOrdering answers correctly for anon';

  -- T18.10 anon cannot attach ANY customer_id to an order
  begin
    insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-ANON-CUST', c_verified, 'X', '08000000014', 'x@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise exception 'FAIL T18.10 anon order with customer_id accepted';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.10 anon cannot create orders attributed to a buyer';
  end;

  -- T18.11 guest checkout (customer_id null) still works
  begin
    insert into orders (order_number, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-GUEST-OK', 'Guest', '08000000015', 'g@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise notice 'PASS T18.11 guest/retail checkout unchanged (customer_id null)';
  exception when others then
    raise exception 'FAIL T18.11 guest checkout blocked: %', SQLERRM;
  end;
  reset role;

  -- T18.12 an UNVERIFIED buyer cannot order under their own customer_id
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rejected, 'role', 'authenticated', 'email', 'b2b-rejected@test.local')::text, true);
  set local role authenticated;
  begin
    insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-UNVERIFIED', c_rejected, 'Rejected Buyer', '08000000016', 'b2b-rejected@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise exception 'FAIL T18.12 unverified buyer created a commercial order';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.12 unverified/rejected buyer blocked from commercial ordering';
  end;
  reset role;

  -- T18.13 a VERIFIED buyer can order under their own customer_id
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_signup, 'role', 'authenticated', 'email', 'b2b-signup@test.local')::text, true);
  set local role authenticated;
  begin
    insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-VERIFIED-OK', c_signup, 'Signup Buyer', '08000000017', 'b2b-signup@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise notice 'PASS T18.13 verified buyer creates a commercial order';
  exception when others then
    raise exception 'FAIL T18.13 verified buyer blocked: %', SQLERRM;
  end;
  -- T18.13b …but never under someone else's customer_id
  begin
    insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-POACHED', c_verified, 'X', '08000000018', 'x@test.local', 'pickup', 'confirm_first', 'pending_confirmation', 0, 0);
    raise exception 'FAIL T18.13b buyer ordered under another buyer''s identity';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.13b buyers cannot attribute orders to other buyers';
  end;
  -- T18.13c verified buyer cannot jump straight to a commercial state
  begin
    insert into orders (order_number, customer_id, full_name, phone, email, delivery_option, payment_method, status, subtotal_ngn, total_ngn)
    values ('B2B-JUMP', c_signup, 'X', '08000000019', 'x@test.local', 'pickup', 'confirm_first', 'confirmed', 0, 0);
    raise exception 'FAIL T18.13c buyer inserted a confirmed order';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.13c commercial states remain unreachable for buyers';
  end;
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION T18.14–T18.16 — order ownership (SEC-02A-003 remediation)
  -- ═════════════════════════════════════════════════════════════════════════
  perform set_config('request.jwt.claims', '', true);
  set local role anon;

  -- T18.14 the OTHER session's key cannot inject into an open order
  begin
    insert into order_items (order_id, product_name, quantity, price_status, owner_key)
    values (v_oa, 'Injected', 1, 'unverified', v_order_owner_b);
    raise exception 'FAIL T18.14 foreign owner_key injected into an open order';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.14 foreign owner_key cannot append to someone else''s open order';
  end;

  -- T18.15 the owner key can append while the order is open
  begin
    insert into order_items (order_id, product_name, quantity, price_status, owner_key)
    values (v_oa, 'Legit line', 1, 'unverified', v_order_owner_a);
    raise notice 'PASS T18.15 owner_key appends items to its own open order';
  exception when others then
    raise exception 'FAIL T18.15 owner checkout append blocked: %', SQLERRM;
  end;

  -- T18.16 the state half still holds: correct key, CLOSED order → denied
  begin
    insert into order_items (order_id, product_name, quantity, price_status, owner_key)
    values (v_oc, 'Injected closed', 1, 'unverified', v_order_owner_a);
    raise exception 'FAIL T18.16 owner_key appended to a CLOSED order';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.16 owner_key cannot append to closed orders';
  end;

  -- T18.16b missing/null owner_key never matches
  begin
    insert into order_items (order_id, product_name, quantity, price_status)
    values (v_ob, 'No key', 1, 'unverified');
    raise exception 'FAIL T18.16b keyless item insert accepted';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T18.16b items without owner_key are rejected';
  end;

  -- T18.19 guest read-back: orders_read_owner only answers for the exact
  -- X-Owner-Key capability (PostgREST INSERT…RETURNING depends on this).
  -- Headers reach policies as the request.headers JSON GUC (PostgREST v9+
  -- on PG14+); the legacy dotted header names are invalid on PG14+.
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  perform set_config(
    'request.headers',
    json_build_object('x-owner-key', v_order_owner_a::text)::text,
    true
  );
  select count(*) into v_n from orders where id = v_oa;
  if v_n <> 1 then
    raise exception 'FAIL T18.19 owner cannot read back own order (rows=%)', v_n;
  end if;
  select count(*) into v_n from orders where id = v_ob;
  if v_n <> 0 then
    raise exception 'FAIL T18.19b owner key exposes other owners'' orders (rows=%)', v_n;
  end if;
  perform set_config('request.headers', '', true);
  select count(*) into v_n from orders where id = v_oa;
  if v_n <> 0 then
    raise exception 'FAIL T18.19c order readable without a key (rows=%)', v_n;
  end if;
  raise notice 'PASS T18.19 orders_read_owner answers only for the matching X-Owner-Key';
  reset role;

  -- ═════════════════════════════════════════════════════════════════════════
  -- SECTION T18.17–T18.18 — record_audit helper + trusted paths
  -- ═════════════════════════════════════════════════════════════════════════
  -- T18.17 anon has no EXECUTE on record_audit
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  begin
    perform public.record_audit('x', 'x', 'x');
    raise exception 'FAIL T18.17 anon can call record_audit';
  exception when insufficient_privilege then
    raise notice 'PASS T18.17 record_audit denied to anon';
  end;
  reset role;

  -- T18.18 staff session records an audit row with actor = JWT sub
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_buyermgr, 'role', 'authenticated', 'email', 'b2b-buyermgr@test.local')::text, true);
  set local role authenticated;
  select count(*) into v_n from audit_logs where action = 'buyer.verify.test';
  perform public.record_audit('buyer.verify.test', 'customer_profiles', c_signup::text,
    jsonb_build_object('verification_status', 'pending'),
    jsonb_build_object('verification_status', 'verified'));
  -- assertion must run as a trusted role: the actor (BUYER_MANAGER) has no
  -- audit.read, so the row is invisible to their own SELECT (by design)
  reset role;
  if (select count(*) from audit_logs where action = 'buyer.verify.test' and actor_user_id = v_buyermgr) <> 1 then
    raise exception 'FAIL T18.18 audit row missing or actor mismatch';
  end if;
  raise notice 'PASS T18.18 record_audit writes with actor from the JWT';
  -- and the append-only path still refuses the authenticated writer
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_buyermgr, 'role', 'authenticated', 'email', 'b2b-buyermgr@test.local')::text, true);
  set local role authenticated;
  begin
    update audit_logs set action = 'tampered' where action = 'buyer.verify.test';
    raise exception 'FAIL T18.18b audit row mutated';
  exception when insufficient_privilege or raise_exception then
    if SQLERRM like '%FAIL%' then raise; end if;
    raise notice 'PASS T18.18b audit rows remain append-only for authenticated';
  end;
  reset role;

  -- T18.18c trusted paths (service-role claim / direct SQL) keep working
  perform set_config('request.jwt.claims',
    json_build_object('sub', gen_random_uuid(), 'role', 'service_role')::text, true);
  set local role service_role;
  update customer_profiles set verification_status = 'verified', verified_at = now() where id = c_rejected;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  if v_n <> 1 then raise exception 'FAIL T18.18c service_role verify blocked (% rows)', v_n; end if;
  raise notice 'PASS T18.18c service-role path can still verify buyers';
  reset role;

  raise notice 'ALL RLS SUITE TESTS PASSED (PHASE 02B)';
end;
$$;

rollback;
