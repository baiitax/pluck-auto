# 12 — Phase 02A Security Acceptance (Phase 02A.4)

**Date:** 2026-12-14 · **Branch:** `feature/phase-02-admin-foundation` · **Commits:** implementation `0f01071`, docs `4ac7cb6`, corrections/tests `3493c00` · **Re-issued:** 2026-12-15 after hosted execution (+ this docs commit) · **Assessor basis:** 20 independent gates G01–G20.

## Decision: **ACCEPTED**

Phase 02A is **ACCEPTED: all 20 gates PASS**. The hosted blocker was resolved by the user's explicit selection of the Supabase project already connected to Vercel `pluck-auto` (`dawakin-kudu-ems` / `ofawvngsneatjwjmiust`) as the authorized target — no existing project was touched without consent, no plan upgraded. The full migration chain, schema verification, bootstrap, real authentication/cookie lifecycle, and distinct-identity REST-with-JWT matrices all executed green against hosted services (evidence in `docs/phase-02/evidence/`, summaries in `hosted-acceptance-run.txt` and `hosted-migration-apply.txt`).

**Scope statement:** acceptance covers the Phase 02A code + database against hosted GoTrue/PostgREST/Postgres via a production build of the app (env → hosted project). It does not cover a Vercel production deployment of this branch (GitHub push remains credential-blocked; no-deploy constraint unchanged) and does not cover production-domain (`https`) cookie flags.

**Phase 02B is now un-gated** subject to its own prerequisites (doc 12a gap items resolved by this acceptance; `0004_b2b_buyer_verification.sql` and docs 13–20 may proceed).

## Gate table (G01–G20)

| Gate | Description | Status | Basis |
| --- | --- | --- | --- |
| G01 | Hosted staging project identity (ref, region, API URL) | **PASS** (hosted) | `dawakin-kudu-ems`, ref `ofawvngsneatjwjmiust`, us-east-1, `https://ofawvngsneatjwjmiust.supabase.co`, ACTIVE_HEALTHY, PG 17.12.0.002 — user-selected target; pre-migration snapshot recorded (`hosted-pre-migration-snapshot.txt`) |
| G02 | Migration chain applied on hosted + migration history verified | **PASS** (hosted) | history: pre-existing `0000_init`, `0001_append_only_audit_logs` + `0001`–`0006` (`20261215165358`→`165712`), applied via `create_migration` (rollback-on-failure), zero collisions with the co-hosted app (`hosted-migration-apply.txt`) |
| G03 | Schema & seed verification | **PASS** (hosted) | DO-block 12/12 executed without exception + 20/20 row-based checks (RLS 27/27, 69 grants/9 roles, anon execute matrix, append-only trigger, seeds9/8/12/8/9, their 9 tables intact) (`hosted-migration-apply.txt`) |
| G04 | Hosted REST API health + anon key usable | **PASS** (hosted) | REST-with-anon matrix 14/14 (public catalogue visible, staff/audit/orders/quotes/supplier/inventory/requests/customers all 0 rows), service health auth/db/rest/storage/realtime ACTIVE_HEALTHY |
| G05 | SUPER_ADMIN bootstrap executed (synthetic identity) | **PASS** (hosted) | SQL path (`auth.users` + `extensions.crypt()` + profile + assignment); SUPER_ADMIN with 17 permissions verified; identities in `.secrets/acceptance.env` (doc 09 §4 B3) |
| G06 | Real auth tests: valid/invalid/unknown login, unauth redirect, expiry, logout, session-reuse rejected | **PASS** (hosted) | **19/19** (`hosted-auth-session-tests.log`): unauth redirect + 5 deep links, configured surface, no registration/prefill, invalid password & unknown email → GoTrue `400 invalid_credentials` + generic UI error, valid login → `/admin`, dashboard renders, logout clears cookies, reuse after logout rejected, expired session (revoked refresh) rejected, zero page errors |
| G07 | Session cookie inspection (flags, no tokens in localStorage) | **PASS** (hosted) with finding **SEC-02A-009** | `sb-ofawvngsneatjwjmiust-auth-token`: path=/, SameSite=Lax, max-age 400d; localStorage/sessionStorage empty. `httpOnly=false`/`secure=false` is `@supabase/ssr` v0.12.7 `DEFAULT_COOKIE_OPTIONS` by design (browser flow) — recorded as accepted risk with remediation notes (doc 11) |
| G08 | No public staff registration; no default credentials | **PASS** (local, DB-enforced) | e2e-admin 8/8 (re-run 2026-12-15: `admin-e2e-unconfigured-rerun.log`) + zero client write grants on staff tables (`schema-verification.txt` #10, hosted #09) |
| G09 | Comprehensive RLS regression, distinct identities | **PASS** (local + hosted) | local 86/86 (`rls-final-green.log`); **hosted: anon 14/14 + distinct-identity matrix 39/39** (`hosted-rest-matrix.log`) — anon/non-staff/AUDITOR/SUPER_ADMIN across catalogue, staff, roles, audit, inventory, RPC permission helpers (0/9/17/denied), client write denials, guest checkout, closed-order injection denied (42501) |
| G10 | Audit immutability incl. trigger bypass + superuser trust boundary | **PASS** (LOCAL) | T13.1–13.11 incl. owner-level T13.11 |
| G11 | Order/quote isolation; pre-confirmation injection not bypassable | **PASS** (LOCAL) with residual **SEC-02A-003** | T14.1–14.16; closed-order injection red→green (0006); re-proven hosted (G09-H) |
| G12 | Supplier/inventory confidentiality | **PASS** (LOCAL) | T15.1–15.10 |
| G13 | SECURITY DEFINER attack testing (NULL/malformed/substitution) | **PASS** (LOCAL) | T16.1–16.9 |
| G14 | Permission-matrix attacks at route + DB level | **PASS** (LOCAL) | T17.1–17.9 + e2e-admin route redirects |
| G15 | Matrix parity TS ↔ SQL (source of truth `permissions.ts`) | **PASS** | unit parity both directions; 9 roles × 17 keys = 69 grants (hosted count = 69) |
| G16 | Storefront regression 16/16 | **PASS** | `scripts/e2e.mjs` — re-run 2026-12-15 against hosted data, 16/16 |
| G17 | Admin e2e 8/8 | **PASS** | `scripts/e2e-admin.mjs` — re-run 2026-12-15 (unconfigured build) 8/8 |
| G18 | Static: lint 0/0, tsc 0, unit 29/29, build 33/33 routes | **PASS** | re-run 2026-12-15 after SEC-02A-008 fix: lint 0, tsc 0, unit 29/29, build OK |
| G19 | Visual QA (desktop+mobile, overflow, console errors) | **PASS** | "No problems detected" |
| G20 | Hosted end-to-end: real identities through GoTrue → REST → RLS | **PASS** (hosted) | Playwright valid login → real GoTrue session cookie → server `getCurrentStaff()` → RLS-backed dashboard → logout/revocation → same identities' JWTs through PostgREST/RLS matrix (G06 + G09 hosted chain) |

**Tally:** PASS 20 · BLOCKED 0 · no gate forced to ACCEPTED.

## Findings carried into the decision

See doc 11 (SEC-02A-001…007). Fixed: 001, 002, 004, 005, 006, 007. Open: **003 (MEDIUM, Phase 02B)**.

New from the hosted run (2026-12-15):

- **SEC-02A-008 (MEDIUM, fixed same day):** `getCurrentStaff()` PostgREST embed `staff_role_assignments(staff_roles(name))` is ambiguous — `staff_role_assignments` holds two FKs to `staff_profiles` (`staff_profile_id` + `assigned_by`, migration 0003) — PGRST201 denied **every** staff login on hosted (AccessDenied). Fix: FK hint `!staff_role_assignments_staff_profile_id_fkey` in `src/lib/admin/auth.ts`. Verified live; unreachable by the SQL-only local harness, which is exactly why hosted acceptance exists.
- **SEC-02A-009 (LOW, accepted):** session cookies carry neither `HttpOnly` nor `Secure` — inherent to `@supabase/ssr` browser flow (`DEFAULT_COOKIE_OPTIONS`); no tokens in localStorage (primary XSS surface) and SameSite=Lax hold. Remediation path (server-side session exchange) recorded for a future phase; not a Phase 02A gate failure.
- **Environment note (not a finding):** hosted GoTrue had the Email provider disabled (422 on password grant) → enabled via `update_auth_config` (`external_email_enabled: true`) to make admin login possible at all; `disable_signup` stayed true; only synthetic identities exist in `auth.users`; the co-hosted election app does not use GoTrue.

## Authorization resulting from this acceptance

1. **Phase 02B may begin** (docs 13–20, migration `0004_b2b_buyer_verification.sql`, `/account/*` + `/admin/buyers/*`, `assertBuyerEligibleForCommercialOrdering`) — doc 12 no longer BLOCKED.
2. Remaining operational debt (not acceptance-gating): GitHub push of `main` (blocked on a write-capable token; rotate the exposed PAT), Vercel deployment/verification once pushed (no-deploy constraint unchanged until user directs otherwise).
