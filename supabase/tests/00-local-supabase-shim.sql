-- ─────────────────────────────────────────────────────────────────────────────
-- LOCAL-ONLY Supabase environment shim (Phase 02A validation harness)
--
-- This script is executed ONLY by scripts/run-rls-tests.mjs against a
-- throwaway local PostgreSQL instance. It recreates the parts of a Supabase
-- project that migrations 0001–0003 depend on:
--   * roles anon / authenticated / service_role (service_role = BYPASSRLS)
--   * schema auth with auth.users and auth.uid()/auth.role() helpers
--   * Supabase-style default privileges (least privilege: no TRUNCATE,
--     no REFERENCES, no TRIGGER for client roles)
--
-- It is NEVER applied to a hosted Supabase project (hosted projects already
-- provide these objects).
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Roles ────────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;

-- Supabase-style least-privilege defaults for client roles:
-- data operations only (no TRUNCATE / REFERENCES / TRIGGER).
alter default privileges in schema public
  grant select, insert, update, delete on tables
  to anon, authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences
  to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions
  to anon, authenticated, service_role;

-- ── auth schema ──────────────────────────────────────────────────────────────
create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  encrypted_password text,
  email_confirmed_at timestamptz,
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- No client role may read auth.users (parity with hosted Supabase).
revoke all on auth.users from anon, authenticated;
grant select on auth.users to service_role;

-- ── auth helpers (Supabase-compatible semantics) ─────────────────────────────
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
    ''
  )::uuid;
$$;

create or replace function auth.role()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    'anon'
  );
$$;

grant execute on function auth.uid() to public;
grant execute on function auth.role() to public;
