# 08 — Migration Validation (Phase 02A.1)

**Chain validated:** `0001 → 0002 → 0003 → 0004 → 0005 → 0006` (+ local shim, local only) · **Corrections commit:** `3493c00`

## 1. Execution result

All six migrations apply cleanly and idempotently-enough for a fresh database (each is written for first application; `create policy`/`drop policy if exists` patterns tolerate re-run of the corrective files). Evidence: `evidence/migration-apply.log`, `evidence/schema-verification.txt`.

| File | Role | Result |
| --- | --- | --- |
| `0001_initial_schema.sql` | Base schema (untouched) | APPLIED |
| `0002_seed_catalogue.sql` | Reference + 9 Keyjoint records (corrected — §2.1) | APPLIED |
| `0003_admin_security_foundation.sql` | Admin tables, matrix, RLS, triggers (untouched) | APPLIED |
| `0004_has_staff_permission_anon_execute.sql` | **New** functional corrective (SEC-02A-005) | APPLIED |
| `0005_audit_log_read_policy.sql` | **New** security corrective (SEC-02A-001) | APPLIED |
| `0006_order_items_guard_and_grants.sql` | **New** security corrective (SEC-02A-002) | APPLIED |

**No migration was rewritten after application anywhere.** `0001` and `0003` are byte-identical to the pushed implementation. Migrations `0004–0006` are new forward-only files. The only edit to an existing file is §2.1.

## 2. Corrective-migration ledger (documented reasons)

### 2.1 `0002` cast correction — finding SEC-02A-004 (pre-first-application fix)

- **Defect:** `insert into product_fitments … select … v.engines …` assigned a `text` VALUES column into `text[]` — a hard error on **any** PostgreSQL. The file had never been executed on any database (no hosted project exists; local validation was its first execution), so a *forward-only corrective after* it could not exist: the chain would be permanently broken at 0002.
- **Fix:** explicit `'{}'::text[]` / `v.engines::text[]` casts + a comment in the file. **No seeded value changed.** `supabase/seed.sql` (mirrored copy, enforced by unit test) updated in lockstep.
- **Proof of no data drift:** `evidence/seed-stability.log` — product id/slug snapshot identical after 0005 and 0006; seed-integrity unit tests pass (29/29).
- **Classification:** operational/deployment bug found *by* validation, fixed before first real application.

### 2.2 `0004` — anon EXECUTE on policy-referenced helpers (SEC-02A-005, CRITICAL functional)

`0003` revoked `EXECUTE` on `has_staff_permission(text)` and `is_active_staff()` from `anon`, but its own public-table policies (`products_read`, `orders_read`, `orders_insert`, `inventory_read`, `supplier…`, `staff_profiles_*`, …) call those helpers under role `anon`. The non-staff arm of the OR is evaluated for every row that fails the public arm (e.g. a draft product) → `permission denied for function` aborts the **entire** catalogue query and blocks guest checkout. This would have broken the hosted storefront on first application. `0004` grants `anon` execute on exactly those two helpers; both bodies return `false` for a missing/foreign JWT claim, so anon learns only booleans about its own (absent) claims. `staff_permission_keys()` (full permission list, server-side only) remains denied to anon — verified by the suite and by `02-schema-verification.sql`.

### 2.3 `0005` — audit trail read policy (SEC-02A-001, MEDIUM)

`0003` left `audit_logs` with **zero** client `SELECT` policies: even an AUDITOR holding `audit.read` could not read the audit trail (red evidence: FAIL T13.5). `0005` adds `audit_logs_staff_read` for `has_staff_permission('audit.read')`. Immutability is unchanged (no client write grants + append-only trigger + `0006`'s TRUNCATE revoke).

### 2.4 `0006` — order-item state guard + client-privilege hardening (SEC-02A-002, MEDIUM)

`0003` kept `order_items_insert WITH CHECK (true)` for guest checkout; validation proved it also allowed appending items to **any** order, including orders in commercial states (`confirmed`/`paid`/`shipped`/`delivered`/`cancelled`) — red evidence: FAIL T14.15. `0006` adds `order_parent_is_open(uuid)` (SECURITY DEFINER, pinned `search_path`, boolean for a caller-supplied UUID only; `EXECUTE` granted to `anon` because checkout runs as anon) and retightens the policy. Residual limitation SEC-02A-003 (open-order ownership) is documented in docs 10/11, not silently closed. `0006` also revokes `TRUNCATE, REFERENCES, TRIGGER` from `anon`/`authenticated` on all public tables for hosted-parity least privilege (idempotent).

## 3. Schema & seed verification (12 checks — PASSED)

`supabase/tests/02-schema-verification.sql` asserts: 5 admin tables present; RLS enabled on all 27 public tables; PKs/FKs/unique/CHECK/index inventory; SECURITY DEFINER + pinned `search_path` on all four helpers; anon execute matrix (policy helpers callable → false, `staff_permission_keys` denied); authenticated helper grants present; append-only trigger present; zero client write/TRUNCATE grants on admin tables; matrix totals **9 roles / 69 grants** (17 permission keys); hardened policy set present. Output: `evidence/schema-verification.txt`.

## 4. Backup & recovery (documented per plan)

- **Hosted (when available):** before applying `0004+`, take a logical backup (`pg_dump --schema-only` + `pg_dump --data-only` of `public` via the platform dump API or `execute_query`-captured `pg_dump` equivalent), store off-repo; recovery = restore into the same project or a fresh project and replay migrations forward. The corrective files are additive (one `GRANT`, one `CREATE POLICY`, one helper + policy replace, one policy replace + revokes) — each has an explicit inverse (`REVOKE`/`DROP POLICY`/`DROP FUNCTION`) documented in its header if a rollback is ever required. No destructive change exists in the chain: nothing is dropped that pre-exists except two replaceable policies (`order_items_insert` — replaced, not dropped-and-lost; its previous definition is in `0003`).
- **Local harness:** cluster is throwaway by design (`.rls-pgdata/` recreated every run); recovery = re-run `node scripts/run-rls-tests.mjs`.
- **Application data:** Phase 02A performs no production data writes; the seed is reference data only (9 Keyjoint records, no prices invented).

## 5. Reproduce

```bash
npm install --no-save embedded-postgres   # test-only, not in package.json
node scripts/run-rls-tests.mjs            # → exit 0, evidence in docs/phase-02/evidence/
```
