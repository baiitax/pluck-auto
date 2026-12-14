# 10 — RLS & Security Regression Report (Phase 02A.3)

**Suite:** `supabase/tests/phase-02a-rls-test.sql` (86 checks, single transaction, rolled back) · **Runner:** `scripts/run-rls-tests.mjs` (real PostgreSQL 19.0, throwaway cluster) · **Corrections commit:** `3493c00` · **Environment: LOCAL harness — hosted REST-with-JWT equivalent is BLOCKED (doc 12).**

## 1. Red → red → green evidence chain (fresh database per run)

| Phase | Applied | Expected | Actual | Passes before failure | Evidence |
| --- | --- | --- | --- | --- | --- |
| A | shim + 0001–0003 + 0004 | FAIL at **T13.5** (auditor cannot read audit trail) | `FAIL T13.5` ✓ | 35 | `evidence/rls-red1-audit-read.log` |
| B | + 0005 (audit read policy) | FAIL at **T14.15** (closed-order injection) | `FAIL T14.15` ✓ | 57 | `evidence/rls-red2-order-guard.log` |
| C | + 0006 (order guard) | **ALL PASS** | `ALL RLS SUITE TESTS PASSED` ✓ | **86/86** | `evidence/rls-final-green.log` |

Both red states are genuine pre-fix reproductions of findings SEC-02A-001/002 on the exact shipped migrations — not simulated. `evidence/rls-local-summary.json` records the machine-readable result; schema verification (12 checks) and seed id/slug stability also pass in phase C.

## 2. Identities used (distinct, synthetic)

| Identity | PG role | JWT claim role | Notes |
| --- | --- | --- | --- |
| guest/anonymous | `anon` | *(absent)* | storefront |
| ordinary user A | `authenticated` | `authenticated` | customer `rls-nonstaff@…` |
| ordinary user B (unrelated) | `authenticated` | `authenticated` | second-tenant checks |
| limited staff (INVENTORY_MANAGER) | `authenticated` | `authenticated` | no orders/audit/staff.read |
| ORDER_MANAGER | `authenticated` | `authenticated` | orders.read/write |
| FINANCE_VIEWER | `authenticated` | `authenticated` | pricing.read, no approve |
| AUDITOR | `authenticated` | `authenticated` | audit.read (post-0005) |
| ADMIN | `authenticated` | `authenticated` | all but staff.manage |
| SUPER_ADMIN-equivalent | *(owner path only for T13.11)* | — | superuser trust boundary |
| forged claimant | `authenticated` | `service_role` (forged) | proves claims are not trusted by PG |

## 3. Section results (all PASS in final state)

| Section | Checks | Result | Highlights |
| --- | --- | --- | --- |
| A. Catalogue (T11.1–11.15) | 15 | PASS | anon/authenticated read published+awaiting only; drafts, supplier SKUs, `supplier_products`, cost/price history, inventory all denied; supplier *display names* still public (by design) |
| B. Staff isolation (T12.1–12.15) | 15 | PASS | anon/non-staff see zero staff rows; self-read only for staff without `staff.read`; roster visible with `staff.read`; inactive staff gain nothing; **forged `role` claim grants nothing** (PG role governs) |
| C. Audit (T2, T13.1–13.11) | 12 | PASS | anon/non-unauthorised-staff denied; AUDITOR reads only with `audit.read`; client UPDATE/DELETE/TRUNCATE/drop-trigger/disable-trigger all denied (grants + RLS + append-only trigger); **owner-level immutability proven (T13.11)** — superuser/owner bypasses RLS but *not* the trigger; trigger bypass by staff impossible without owner rights (documented trust boundary) |
| D. Orders & quotes (T14.1–14.16) | 16 | PASS | anon/ordinary cannot read orders/quotes/compatibility; guest checkout inserts (pre-confirmation) and quote submission still work; commercial states (`confirmed`/`paid`/`shipped`/`delivered`/`cancelled`) unreachable for clients; cross-customer read denied; **closed-order item injection denied (T14.15, post-0006)**; orphan item denied; legit checkout item into open order allowed (T14.16); no client UPDATE path on orders |
| E. Supplier/inventory confidentiality (T15.1–15.10) | 10 | PASS | ORDER_MANAGER/INVENTORY split respected; `supplier_products`/`supplier_price_history` need `suppliers.read`; **no client role can change selling prices** (T15.9, 0 rows — admin pricing stays server-side) |
| F. SECURITY DEFINER attacks (T16.1–16.9) | 9 | PASS | anon executes policy helpers → always `false` (0004 contract); `staff_permission_keys` denied to anon; non-staff → false; `NULL` permission → false; SQL-injection-shaped parameter → false (parameterised, no dynamic SQL); UUID-shaped identity substitution → false for non-staff |
| G. Permission-matrix attacks (T17.1–17.9) | 9 | PASS | DB seed = 9 roles/69 grants (17 keys) matching `permissions.ts` (unit-tested both directions); limited roles cannot read beyond their grants; FINANCE_VIEWER cannot write prices; **ADMIN cannot assign SUPER_ADMIN** (no client write path on assignments) |

## 4. Residual risks & boundaries (not hidden)

1. **SEC-02A-003 (MEDIUM, residual):** order-item injection into *another customer's OPEN order* remains possible for an authenticated client, because guest orders carry no ownership column and `order_items_insert` can only state-gate. Fixing requires an order-ownership/session architecture decision — **scheduled for Phase 02B order module, explicitly not faked here.**
2. **Superuser trust boundary:** the harness superuser (and any hosted service-role/owner path) bypasses RLS by PostgreSQL design; application code must never run client input as owner. Mitigations: SECURITY DEFINER helpers with pinned `search_path` + restricted execute; append-only trigger fires even for owner (T13.11).
3. **Hosted default privileges:** local shim approximates Supabase default privileges; hosted `ALTER DEFAULT PRIVILEGE` behaviour must be re-verified on first hosted run (part of G02/G09 re-validation).
4. **Anon helper execute (0004):** by-construction false for anon; listed as accepted trade-off — the alternative (policy errors) breaks the storefront. `staff_permission_keys` remains denied.

## 5. Reproduce

```bash
node scripts/run-rls-tests.mjs   # exit 0 ⇔ red1=T13.5, red2=T14.15, green=86/86, verification PASS
```
