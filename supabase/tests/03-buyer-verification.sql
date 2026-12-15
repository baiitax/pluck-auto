-- ─────────────────────────────────────────────────────────────────────────────
-- Phase 02B — buyer verification schema verification (emitted as evidence rows).
-- Companion to 02-schema-verification.sql; requires migration 0007.
-- Every check prints  OK <label>  or raises  VERIFY-FAIL <label>.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_n bigint;
  v_txt text;
  v_ok boolean;
begin
  -- 1. buyer columns on customer_profiles
  select count(*) into v_n from information_schema.columns
  where table_schema = 'public' and table_name = 'customer_profiles'
    and column_name in ('company_name','rc_number','business_address',
                        'verification_status','verification_note',
                        'verification_submitted_at','verified_by','verified_at');
  if v_n <> 8 then raise exception 'VERIFY-FAIL buyer columns present (%/8)', v_n; end if;
  raise notice 'OK buyer profile columns (8/8)';

  -- 2. verified-requires-company check constraint
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_buyer_verified_requires_company'
      and conrelid = 'customer_profiles'::regclass
  ) then
    raise exception 'VERIFY-FAIL chk_buyer_verified_requires_company missing';
  end if;
  raise notice 'OK verified buyers must carry company_name';

  -- 3. verification index
  if not exists (
    select 1 from pg_indexes
    where schemaname = 'public' and indexname = 'customer_profiles_verification_idx'
  ) then
    raise exception 'VERIFY-FAIL verification status index missing';
  end if;
  raise notice 'OK verification_status index present';

  -- 4. owner_key columns
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='owner_key')
     or not exists (select 1 from information_schema.columns
                    where table_schema='public' and table_name='order_items' and column_name='owner_key') then
    raise exception 'VERIFY-FAIL owner_key columns missing';
  end if;
  raise notice 'OK orders.owner_key + order_items.owner_key present';

  -- 5. SECURITY DEFINER helpers: pinned search_path (record_audit, eligibility,
  --    order guard). The trigger function is plain plpgsql by design.
  for v_txt in
    select proname from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in
      ('assertbuyereligibleforcommercialordering','order_item_parent_allows','record_audit')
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
  -- guard against silent case-fold misses: all three must have been visited
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in
        ('assertbuyereligibleforcommercialordering','order_item_parent_allows','record_audit')) <> 3 then
    raise exception 'VERIFY-FAIL helper function set incomplete';
  end if;

  -- 6. execute matrix
  if not has_function_privilege('anon', 'public.assertBuyerEligibleForCommercialOrdering(uuid)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon cannot call eligibility helper (orders policy needs it)';
  end if;
  if not has_function_privilege('anon', 'public.order_item_parent_allows(uuid, uuid)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon cannot call order ownership helper (policy needs it)';
  end if;
  if has_function_privilege('anon', 'public.record_audit(text, text, text, jsonb, jsonb)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL anon can call record_audit';
  end if;
  if not has_function_privilege('authenticated', 'public.record_audit(text, text, text, jsonb, jsonb)', 'EXECUTE') then
    raise exception 'VERIFY-FAIL authenticated lost record_audit';
  end if;
  raise notice 'OK execute matrix (policy helpers callable by anon; record_audit staff-only)';

  -- 7. policies present
  if not exists (select 1 from pg_policies where tablename='customer_profiles' and policyname='customer_profiles_admin_read')
     or not exists (select 1 from pg_policies where tablename='customer_profiles' and policyname='customer_profiles_admin_verify')
     or not exists (select 1 from pg_policies where tablename='orders' and policyname='orders_insert')
     or not exists (select 1 from pg_policies where tablename='orders' and policyname='orders_read_owner')
     or not exists (select 1 from pg_policies where tablename='order_items' and policyname='order_items_insert') then
    raise exception 'VERIFY-FAIL expected02B policies missing';
  end if;
  -- orders_insert must reference the eligibility helper (verified-buyer gate).
  -- INSERT-only policies store their expression in with_check (qual is null);
  -- stored expressions are case-folded: compare lowercased.
  if not exists (
    select 1 from pg_policies
    where tablename='orders' and policyname='orders_insert'
      and lower(coalesce(with_check, qual, '')) like '%assertbuyereligibleforcommercialordering%'
  ) then
    raise exception 'VERIFY-FAIL orders_insert lacks eligibility gate';
  end if;
  if not exists (
    select 1 from pg_policies
    where tablename='order_items' and policyname='order_items_insert'
      and lower(coalesce(with_check,'')) like '%order_item_parent_allows%'
  ) then
    raise exception 'VERIFY-FAIL order_items_insert lacks ownership helper';
  end if;
  raise notice 'OK02B policy set present and wired to helpers';

  -- 8. verification guard trigger
  if not exists (
    select 1 from pg_trigger t
    where t.tgrelid = 'customer_profiles'::regclass
      and t.tgname = 'customer_profiles_verification_guard'
      and not t.tgisinternal
  ) then
    raise exception 'VERIFY-FAIL verification guard trigger missing';
  end if;
  raise notice 'OK customer_profiles verification guard trigger present';

  -- 9. eligibility answers (direct, superuser path)
  if public.assertBuyerEligibleForCommercialOrdering(gen_random_uuid()) is not false then
    raise exception 'VERIFY-FAIL unknown customer treated as eligible';
  end if;
  raise notice 'OK eligibility helper denies unknown customers';

  -- 10. permission matrix unchanged (no new keys introduced by 0007)
  select count(*) into v_n from role_permissions;
  if v_n <> 69 then raise exception 'VERIFY-FAIL role_permissions total % != 69', v_n; end if;
  select count(*) into v_n from staff_roles;
  if v_n <> 9 then raise exception 'VERIFY-FAIL staff_roles count % != 9', v_n; end if;
  raise notice 'OK role matrix unchanged: 9 roles, 69 grants';

  -- 11. record_audit works on the trusted path (direct SQL, no JWT claim)
  perform public.record_audit('verify.schema', 'schema', '0007');
  if not exists (select 1 from audit_logs where action = 'verify.schema') then
    raise exception 'VERIFY-FAIL record_audit did not write';
  end if;
  raise notice 'OK record_audit writes (actor null without JWT, as designed)';

  raise notice 'BUYER VERIFICATION SCHEMA VERIFICATION PASSED';
end $$;
