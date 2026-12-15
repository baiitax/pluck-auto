# 17 — Buyer Verification RLS & Security Tests (T18.x)

**Suite:** `supabase/tests/phase-02b-rls-test.sql` (25 checks, one transaction, rolled back)
**Schema verification:** `supabase/tests/03-buyer-verification.sql` (13 checks, emitted as `OK …` rows)
**Runner:** `scripts/run-rls-tests.mjs` Phase D (applies 0007 after the Phase A–C choreography, then re-runs the 02A suite to prove no regression)

## 1. Run

```bash
node scripts/run-rls-tests.mjs     # exit 0 ⇔ red1=T13.5, red2=T14.15, green=86/86,
                                   #         02A@0007=86/86, 02B=25/25, verifications PASS
```

Evidence written to `docs/phase-02/evidence/`:

| File | Content |
| --- | --- |
| `phase-02b-rls-suite.log` | full T18.x PASS stream after 0007 |
| `rls-green-post-0007.log` | 02A suite re-run after 0007 (86/86 — no regression) |
| `buyer-verification-schema.txt` | 03 verification (13 OK) |
| `rls-local-summary.json` | machine-readable summary incl. `phaseD` block |

## 2. Check index (all PASS in final state)

| ID | Assertion |
| --- | --- |
| T18.1 | signed-in user can self-provision their own profile as `pending` |
| T18.2 | …but can never mint a `verified` profile (policy and/or guard trigger) |
| T18.3 | rejected buyer can resubmit own row → `pending` |
| T18.4 | buyers cannot set `verified`/`rejected` on their own row (guard raises) |
| T18.5 | non-staff authenticated reads zero other-buyer rows |
| T18.6 | `buyers.read` holder (AUDITOR) reads the roster |
| T18.7b | `buyers.read` **without** `buyers.verify` cannot approve (0 rows) |
| T18.7 | BUYER_MANAGER (`buyers.verify`) approves a pending applicant |
| T18.8 | staff without buyers.read/verify denied reads and updates |
| T18.9 | `assertBuyerEligibleForCommercialOrdering` answers correctly for anon (verified→true, rejected→false, null→false) |
| T18.10 | anon cannot attach any `customer_id` to an order |
| T18.11 | guest/retail checkout (`customer_id` null) still works |
| T18.12 | unverified/rejected buyer blocked from commercial ordering (own id) |
| T18.13 | verified buyer creates a commercial order under own id |
| T18.13b | buyers cannot attribute orders to another buyer's profile |
| T18.13c | commercial states (`confirmed`…) remain unreachable for buyers |
| T18.14 | foreign `owner_key` cannot append to someone else's open order |
| T18.15 | owner key appends items to its own open order |
| T18.16 | correct key + **closed** order still denied (0006 guarantee preserved) |
| T18.16b | item inserts without `owner_key` rejected |
| T18.19 | `orders_read_owner` answers only for the matching `X-Owner-Key` (own row ✓, other owner ✗, no header ✗) |
| T18.17 | `record_audit` denied to anon (no EXECUTE) |
| T18.18 | staff session writes an audit row with `actor = JWT sub` |
| T18.18b | audit rows remain append-only for authenticated (grant/trigger) |
| T18.18c | service-role trusted path can still verify buyers |

## 3. Identity matrix

Distinct synthetic identities per concern: buyers `b2b-signup` (→ pending → approved),
`b2b-verified`, `b2b-rejected`, `b2b-stranger` (no profile); staff `b2b-buyermgr`
(BUYER_MANAGER), `b2b-auditor` (AUDITOR: read-only), `b2b-ordermgr` (ORDER_MANAGER: no
buyers permissions); owner-key holders A/B/C for order ownership. All fixtures are
created inside the rolled-back transaction — nothing persists.

## 4. Conventions (same contract as the 02A suite)

- single `BEGIN … ROLLBACK`; `SET LOCAL ROLE` + `request.jwt.claims` JSON to simulate
  PostgREST sessions (the shim's `auth.uid()` reads the same GUC PostgREST sets);
- `NOTICE: PASS <id>` on success; `FAIL <id>` raises and aborts (the runner keys off it);
- trusted paths = no claim (SQL editor) or `service_role`;
- PostgREST headers reach policies as `current_setting('request.headers', true)::json`
  — the legacy dotted header GUCs are invalid on PG14+ and are not used anywhere.

## 5. Schema verification (03) covers

buyer columns (8/8) · verified-requires-company constraint · status index ·
`owner_key` columns · SECURITY DEFINER + pinned search_path for the three helpers ·
execute matrix (policy helpers callable by anon; `record_audit` staff-only) ·
all five 0007 policies present and wired (`orders_insert` → eligibility helper,
`order_items_insert` → ownership helper, `orders_read_owner`) · guard trigger present ·
eligibility denies unknown customers · role matrix unchanged (9 roles / 69 grants) ·
`record_audit` writes on the trusted path.
