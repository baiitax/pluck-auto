# 09 — SUPER_ADMIN Bootstrap & Authentication Validation (Phase 02A.2)

**Overall status: BLOCKED (hosted)** — every item that requires a hosted Supabase project (GoTrue, cookies, live sessions) is blocked by the free-plan project limit (doc 07 §2). This document records the exact procedures, what was validated locally, and what remains blocked. Nothing was faked to fill the gaps.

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
