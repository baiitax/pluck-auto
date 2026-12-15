# 20 — Phase 02B Acceptance

**Phase:** 02B — B2B Buyer Verification & Business Approval
**Prerequisite gate:** doc 12 marked ACCEPTED (20/20) before any 02B
implementation, per doc 14 §1. The 12a gap report is retained as the historical
SUPERSEDED record.
**Evidence:** `docs/phase-02/evidence/phase-02b/` (+ harness logs under
`evidence/` from doc 06).

## Acceptance criteria vs evidence

| # | Criterion | Verdict | Evidence |
| --- | --- | --- | --- |
| 1 | Migration `0007_b2b_buyer_verification.sql` applied to the authorized hosted project, forward-only, additive | **PASS** | `hosted-pre-0007-snapshot.txt`, `hosted-0007-apply-and-verify.txt` |
| 2 | Schema: `customer_profiles` verification fields (`verified_by` → `staff_profiles`), `orders`/`order_items.owner_key`, guard trigger, 4 helpers, `orders_insert` extended, `orders_read_owner` extended (0003 policy untouched) | **PASS** | post-verify 11 checks, all true |
| 3 | RLS/audit: T18.x suite green against hosted staging **and** locally (real PostgreSQL) | **PASS** | `hosted-rls-suite-runs.txt` (25 checks), `phase-02b-rls-test.sql` (T18.1–T18.19c) |
| 4 | Regression: 02A suite green post-0007 (86/86 hosted + local), 03 suite green (13 hosted), matrix unchanged (69 grants / 9 roles, zero drift) | **PASS** | `hosted-rls-suite-runs.txt`, harness `phases.phaseD` |
| 5 | Buyer routes `/account`, `/account/login`, `/account/signup` + middleware; NO public staff registration anywhere | **PASS** | `e2e-account.mjs` checks 1–3, 5–6; no staff signup route exists |
| 6 | Admin routes `/admin/buyers` (+ `/admin/buyers/{id}`) behind `requireStaff`, page requires `buyers.read`, decision requires `buyers.verify` | **PASS** | `e2e-account.mjs` checks 8–11; grant matrix §5 of doc 14 |
| 7 | `assertBuyerEligibleForCommercialOrdering` gates checkout — pending/rejected/suspended → HTTP 403 `buyer_not_verified` with structured body | **PASS** | e2e-account check 7 (real pending buyer, 403) |
| 8 | Owner attribution: every order + item gets `owner_key`; verified buyer's order persists in the database with `customer_id` set; guest checkout unaffected | **PASS** | e2e-account check 12 (`persisted=supabase`) + hosted SELECT (attributed, owner_key, items=1) |
| 9 | SEC-02A-003 remediation: anon cannot read orders via `customer_id`/`owner_key` (T18.17); `record_audit` EXECUTE denied to anon/authenticated (T18.9/T18.10) | **PASS** | suite + host verification `anon_record_audit_exec=false` |
| 10 | Browser workflow with real identities (§16): sign-up → pending → 403 → admin approves → verified → attributed checkout → no page errors | **PASS** | `e2e-account-run.txt` — **14/14** |
| 11 | Auth config allows buyer signup without weakening the gate (disable_signup=false, mailer_autoconfirm=true, rest preserved) | **PASS** | doc 19 §3 |
| 12 | All gates green: lint, typecheck, unit 29/29, build, e2e 16/16, e2e-admin **8/8** (unconfigured cycle) + 7/8 (configured, expected), harness exit 0 | **PASS** | doc 19 §5 + this run's logs |
| 13 | No credential / service-role / customer-data exposure in code, tests, evidence, or memory | **PASS** | credentials loaded at runtime from `.secrets/acceptance.env`; only key names and synthetic `b2b-e2e-*@test.local` identifiers recorded |
| 14 | Hosted residue clean after all runs (test orders/users/profiles = 0; suites leave only the documented `verify.schema` audit row) | **PASS** | final SELECTs after cleanup |

**Outcome: ACCEPTED (14/14 criteria).**

## Known limitations / deferred (explicitly out of scope for 02B)

1. **Guest quote persistence (SEC-02A-001 finding 2):** a `quotes` INSERT under
   the anon role still cannot return the id (`INSERT policy for quotes` lacks
   RETURNING). The row itself is written (0001); only the returned id fails, so
   the anonymous flow degrades from `persisted` to a confirmed checkout
   reference. Fix belongs to quote-policy work, not buyer verification.
2. **Bundled catalogue ids are not uuids:** `order_items.product_id` stores NULL
   for bundled (non-uuid) products — identity stays in `product_name` /
   `part_number`. The route now coerces safely; a future phase can migrate the
   bundle registry onto real uuids (products table exists with RLS but is empty).
3. **Rejection reason UI:** `buyer_reject_reason` is written by the decision
   action but not yet surfaced in buyer-facing copy (status card states rejected
   plainly).
4. **No email notifications** for approval/rejection decisions.
5. **Production deploy of this phase not performed** (no-deploy constraint);
   hosted verification ran against the authorized Supabase project with the
   production build served locally.

## Phase close (completed)

- Final harness re-run on the accepted code: **exit 0**, "ALL PHASES BEHAVED AS
  EXPECTED" (red1 T13.5/35, red2 T14.15/57, green 86/86, seed stable,
  Phase D: 02A@0007 = 86/86, 02B = 25/25, schema verification true).
- Commit: Phase 02B changeset (docs 13–20, migration 0007, tests,
  `scripts/e2e-account.mjs`, app changes, evidence). Not pushed (push only on
  explicit instruction).
- Hosted test residue: 0 orders / 0 users / 0 profiles (final SELECTs).
