# 09 — SUPER_ADMIN Bootstrap & Authentication Validation (Phase 02A.2)

**Overall status: EXECUTED (hosted, 2026-12-15)** — all B-items below were executed against the Supabase project connected to Vercel `pluck-auto` (`dawakin-kudu-ems` / `ofawvngsneatjwjmiust`, user-authorized target). The §1 table is retained as the pre-execution record of what was blocked and why; **§4 is the execution addendum with results**. Nothing was faked to fill the gaps.

## 1. BLOCKED items (hosted-only)

| # | Item | Why blocked | Planned procedure (executes the moment a project exists) |
| --- | --- | --- | --- |
| B1 | Create `pluck-auto-staging` + record project ref/region/API URL | `create_project` → 400 plan-limit | User frees a free-project slot (pause/delete one of `supabase-cobalt-park` / `dawakin-kudu-ems`) **or** upgrades; then re-run `create_project` |
| B2 | Apply migration chain on hosted; verify `supabase_migrations.schema_migrations` rows for 0001–0006 | no DB | `create_migration`/SQL per file, then read migration history |
| B3 | SUPER_ADMIN bootstrap: create the **synthetic** auth user (decision: synthetic test identity), set password from the non-tracked secret file, insert `staff_profiles` + `staff_role_assignments(SUPER_ADMIN)` via SECURITY DEFINER path or service-role SQL | no DB, no GoTrue | `auth.users` insert with `crypt()` (no auth-admin tool available — SQL path documented), then profile/assignment rows; verify `getCurrentStaff()` resolves roles/permissions |
| B4 | Login tests: valid credentials → session; invalid password → error; unknown email → error; unauth → redirect to `/admin/login`; expired session → redirect; logout → cookie cleared; **session reuse after logout rejected**; no public staff registration anywhere | needs GoTrue + browser with real cookies | Playwright against hosted: assert `Set-Cookie` attributes (`HttpOnly`, `SameSite`, `Secure`, max-age), attempt reuse of captured cookie after logout (expect rejection), grep routes for any registration form (expect none) |
| B5 | Cookie inspection (names, flags, absence of tokens in `localStorage`) | needs a real session | Browser devtools-level assertions in the same run |
| B6 | REST-with-JWT checks (anon/authenticated/service-role request matrix against PostgREST) | needs hosted REST + keys | curl/PostgREST matrix with anon key only; service-role key never leaves the server side |

## 2. What was validated locally (clearly local, not hosted)

| Check | Result | Evidence |
| --- | --- | --- |
| `/admin` and deep admin links redirect unauthenticated → `/admin/login?next=…` | PASS (8/8 e2e-admin) | `evidence/static-regression.txt`, `scripts/e2e-admin.mjs` |
| `/admin/login` renders honest DB-connection warning when unconfigured (no fake success) | PASS | same |
| No public registration control on login; no pre-filled/default credentials | PASS | same |
| Admin never inherits storefront chrome; storefront intact | PASS | same |
| Middleware cookie gate exists for `/admin/:path*` (code-level) | PASS (tsc/lint/build) | `src/middleware.ts` |
| No client INSERT/UPDATE/DELETE/TRUNCATE grants on `staff_profiles`/`staff_roles`/`staff_role_assignments`/`role_permissions`/`audit_logs` → **no public staff registration path is possible at the database level** | PASS | `evidence/schema-verification.txt` check 10 |
| Permission matrix: 9 roles × 17 keys, SQL↔TS parity, `canAssignRole` (only SUPER_ADMIN grants SUPER_ADMIN) | PASS (unit tests, incl. SQL-file parity parse) | `tests/admin-permissions.test.ts` |
| SECURITY DEFINER helpers: pinned `search_path`, restricted execute (anon matrix in doc 08 §3) | PASS (local PG) | `evidence/schema-verification.txt` checks 8–9 |
| SUPER_ADMIN bootstrap script/procedure exists in-repo (documented steps, synthetic identity, no default credentials) | Documented here; **execution blocked** | §1 B3 |

## 3. Honest statement

No real authentication session, cookie, or GoTrue round-trip was executed in this phase, because no hosted project could be created. **Authentication gates G05–G07 and G20 are BLOCKED (doc 12).** Local evidence proves the surrounding surfaces behave correctly (redirects, honest unconfigured states, database-level denial of self-registration) but does **not** prove token issuance, expiry, or cookie behaviour.

Unblock path: free one Supabase free-plan slot (user decision) → resume B1–B6 in this order → then re-run acceptance (doc 12).

## 4. Execution addendum (2026-12-15) — supersedes §1/§3

The user selected the Supabase project already connected to Vercel
(`dawakin-kudu-ems` / `ofawvngsneatjwjmiust`) as the target, so the free-plan
slot problem never applied; B1 was satisfied by that project's existing
identity. All items executed; evidence under `docs/phase-02/evidence/`.

| # | Item | Result | Evidence |
| --- | --- | --- | --- |
| B1 | Project identity recorded | **EXECUTED** — ref `ofawvngsneatjwjmiust`, us-east-1, API `https://ofawvngsneatjwjmiust.supabase.co`, ACTIVE_HEALTHY, PG 17.12 | `hosted-migration-apply.txt` |
| B2 | Migration chain on hosted | **EXECUTED** — history `0000_init`, `0001_append_only_audit_logs` (pre-existing) + `0001`–`0006` (20261215165358→165712), rollback-on-failure, no errors | `hosted-migration-apply.txt` |
| B3 | SUPER_ADMIN bootstrap (synthetic) | **EXECUTED** — SQL path (`auth.users` insert with `extensions.crypt()` + identities + profile + assignment); identities `superadmin@`, `nonstaff@`, `auditor@` `pluck-auto.test` in `.secrets/acceptance.env` (gitignored); verify: SUPER_ADMIN, 17 permissions, non-staff 0 profiles/0 permissions | `hosted-acceptance-run.txt` |
| B4 | Login tests | **EXECUTED — 19/19 PASS**: unauth redirect + deep links, configured surface, no registration, no prefill, invalid password & unknown email rejected (GoTrue `400 invalid_credentials`, generic UI error), valid login → `/admin`, dashboard renders, logout clears cookies, session reuse after logout rejected, expired session rejected (revoked refresh), zero page errors. Prerequisite: hosted Email provider was disabled (422) → enabled via `update_auth_config` (documented in evidence) | `hosted-auth-session-tests.log` |
| B5 | Cookie inspection | **EXECUTED**: `sb-ofawvngsneatjwjmiust-auth-token`, path=/, SameSite=Lax, max-age 400d; localStorage/sessionStorage contain no tokens. **Finding SEC-02A-009**: `httpOnly=false`, `secure=false` — `@supabase/ssr` v0.12.7 `DEFAULT_COOKIE_OPTIONS` (browser flow cannot set HttpOnly); accepted risk with remediation notes in doc 11 | `hosted-auth-session-tests.log`, `hosted-acceptance-run.txt` |
| B6 | REST-with-JWT matrix | **EXECUTED — anon 14/14 + distinct identities 39/39 PASS** (anon / non-staff / AUDITOR / SUPER_ADMIN): catalogue, staff/role/audit/inventory RLS, RPC permission helpers (0/9/17/denied), write denials, guest checkout, closed-order injection denied (42501). Service-role key used only server-side; never in browser or evidence files | `hosted-rest-matrix.log`, `hosted-migration-apply.txt` |

Regression found and fixed during execution: **SEC-02A-008** — the
`getCurrentStaff()` PostgREST embed was ambiguous (two FKs from
`staff_role_assignments` to `staff_profiles`) and denied every staff login on
hosted with PGRST201; fixed with an FK hint in `src/lib/admin/auth.ts`,
re-verified live. See `hosted-acceptance-run.txt`.

Scope note: B4/B5 ran against a production build of the app whose Supabase
env points at the hosted project (GoTrue/PostgREST/DB all hosted). The
Vercel deployment itself was not touched (no deploy; GitHub push still
credential-blocked).
