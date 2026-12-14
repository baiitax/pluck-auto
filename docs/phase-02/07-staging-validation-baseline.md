# 07 — Staging Validation Baseline (Phase 02A.1–02A.4)

**Date:** 2026-12-14 · **Branch:** `feature/phase-02-admin-foundation` · **Implementation commit:** `0f01071` · **Corrections/tests commit:** `3493c00`

## 1. Decisions carried into validation

| Decision | Value | Status |
| --- | --- | --- |
| Staging project | New Supabase project `pluck-auto-staging` (free, us-east-1) | **BLOCKED — see §2** |
| SUPER_ADMIN identity | Synthetic test identity (no personal/real accounts) | Recorded; cannot execute without a database |
| Credentials | Generated password written to a non-tracked temp file; never committed, never logged | Complied |
| Existing projects | `supabase-cobalt-park`, `dawakin-kudu-ems` — **never touched** (no pause/delete/reuse without explicit user authorization; the follow-up question was skipped, which is not consent) | Complied |

## 2. Hosted staging blocker (stop condition — reported, not improvised)

`create_project(pluck-auto-staging)` was rejected with HTTP 400: the free plan allows **2 active projects** and the account already has two (`supabase-cobalt-park`, `dawakin-kudu-ems`). `list_organizations` shows a single organization with no spare capacity. Per the stop conditions (unavailable DB/permissions → report BLOCKED, never improvise):

- no existing project was paused, deleted, or reconfigured;
- no plan upgrade was purchased;
- the call was not repeated.

**Every gate that requires a hosted database, hosted GoTrue, or REST-with-JWT is therefore BLOCKED** (see doc 12). Local-harness results are recorded separately and explicitly labelled *local* — they are not a substitute for hosted validation.

## 3. Local validation harness (what actually ran)

Because no hosted database exists yet, validation ran against a **real PostgreSQL server** embedded in the workspace:

- **Server:** `@embedded-postgres/linux-x64` 19.0.0-beta.20 (real PostgreSQL 19.0 binaries, `initdb`/`postgres`/`pg_ctl`), installed test-only with `npm install --no-save` (package.json untouched); `psql` 17 client.
- **Orchestrator:** `scripts/run-rls-tests.mjs` — boots a throwaway cluster (`.rls-pgdata/`, gitignored, destroyed after each run), applies `supabase/tests/00-local-supabase-shim.sql` + the migration chain with `ON_ERROR_STOP=1`, runs the suite per phase, writes evidence to `docs/phase-02/evidence/`.
- **Shim (local only, never for hosted):** roles `anon`/`authenticated`/`service_role` (non-superuser, non-BYPASSRLS so RLS is genuinely enforced), `auth` schema with `auth.uid()`/`auth.role()` reading `request.jwt.claims`, Supabase-style least-privilege default privileges. Documented as harness-only: hosted Supabase provides these natively.
- **Identity simulation:** `set_config('request.jwt.claims', …, true)` + `set local role …` gives each test a distinct real database identity (anon, ordinary user, staff per role, second unrelated user, superuser/owner).

### Trust model (documented boundaries)

1. **RLS is enforced for real** for `anon`/`authenticated`/`service_role`: none of them own tables or hold BYPASSRLS; policies and grants apply exactly as they would on hosted Supabase.
2. **Superuser trust boundary:** the harness connects as the cluster superuser (the role that owns the schema). PostgreSQL superusers bypass RLS by design; the suite therefore performs *owner-level* checks explicitly (e.g. T13.11 proves the append-only trigger fires even for the table owner) and never treats superuser results as client evidence.
3. **JWT claims are application-level input:** forging `request.jwt.claims` proves that the *database* never trusts claim contents beyond what SECURITY DEFINER helpers parse (tests T12.14/T12.15).
4. **Not covered locally:** GoTrue token issuance/verification, cookie behaviour, PostgREST request shaping, Supabase platform default privileges — all hosted-only, hence BLOCKED gates.

## 4. Evidence index (all synthetic data, redacted)

| File | Content |
| --- | --- |
| `evidence/rls-local-summary.json` | Machine-readable red→red→green result |
| `evidence/rls-red1-audit-read.log` | Pre-0005 state: FAIL T13.5 (35 passes) |
| `evidence/rls-red2-order-guard.log` | Pre-0006 state: FAIL T14.15 (57 passes) |
| `evidence/rls-final-green.log` | Final state: 86/86 ALL PASSED |
| `evidence/schema-verification.txt` | 12 schema/seed checks PASSED |
| `evidence/seed-stability.log` | Product id/slug snapshot identical across corrective migrations |
| `evidence/migration-apply.log` | Full apply log of shim + 0001–0006 |
| `evidence/static-regression.txt` | lint/tsc/unit/build/e2e/visual results |

No secrets, service-role keys, real user data, or customer records appear in any evidence file.
