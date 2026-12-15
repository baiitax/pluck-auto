# 19 — Phase 02B Staged Validation (Hosted Migration, Suites, Browser Workflow)

**Target:** hosted Supabase project `ofawvngsneatjwjmiust` (authorized for Pluck
migrations + verification) + production build on `localhost:3000` with real identities.
**Evidence directory:** `docs/phase-02/evidence/phase-02b/`.

## 1. Pre-migration snapshot → apply → verification

| Step | Result | Evidence |
| --- | --- | --- |
| Pre-state captured | no buyer columns, no `owner_key`, policies at 0003 baseline, 69 grants / 9 roles | `hosted-pre-0007-snapshot.txt` |
| Apply `0007_b2b_buyer_verification.sql` via `execute_query` | success (forward-only, additive) | `hosted-0007-apply-and-verify.txt` |
| Post-apply verification (11 SELECT checks) | buyer cols 8/8 · owner_key both tables · policies 5/5 · guard trigger · helpers 4/4 · both gates *wired* · matrix unchanged 69/9 · anon has no `record_audit` EXECUTE · eligibility answers false for unknown ids | same file |

## 2. RLS suites against staging (doc 12 §16 item)

Executed as single rolled-back transactions through `execute_query`. Because the
connector does not return NOTICE lines, **completion without error is the pass
signal** — any failing assertion raises `FAIL <id>` and aborts the call.

| Suite | Result | Residue after rollback |
| --- | --- | --- |
| `03-buyer-verification.sql` (13 checks) | COMPLETED → all pass | one intentional `verify.schema` audit row (trusted path; append-only thereafter) |
| `phase-02b-rls-test.sql` (T18.x, 25 checks) | COMPLETED → all pass | `b2b-%` users/profiles/orders/audit = **0** |
| `phase-02a-rls-test.sql` (86 checks, post-0007) | COMPLETED → all pass | `rls-%` users/profiles/orders/draft/audit = **0** |

Details: `hosted-rls-suite-runs.txt`. The local harness independently proves the
same suites green on real PostgreSQL with the red→red→green choreography
(`rls-local-summary.json`, exit 0).

Portability fixes made for hosted execution (both suites, local+hosted identical):
- fixture passwords are literal bcrypt-format strings — no `pgcrypto` /
  `extensions.crypt` dependency;
- header GUCs read via `current_setting('request.headers', true)::json` (PostgREST
  v9+ form; legacy dotted names are invalid on PG14+).

## 3. Auth configuration (buyer signup)

Connector `update_auth_config` (SQL cannot change auth config):

| Setting | Before | After |
| --- | --- | --- |
| `disable_signup` | true | **false** |
| `mailer_autoconfirm` | false | **true** |

All other settings preserved verbatim (site_url, jwt_exp 3600, refresh rotation,
phone auth off). Rationale and threat model: doc 14 §5 — email confirmation is
anti-abuse, admin verification is the business gate.

## 4. Browser/workflow tests with real identities (doc 12 §16 item)

`scripts/e2e-account.mjs` — production build, real hosted Supabase, credentials
from `.secrets/acceptance.env` (never printed): **14/14 PASS**
(`e2e-account-run.txt`):

1. navbar Log in / Sign up (desktop + mobile drawer);
2. middleware gate `/account` → `/account/login` (307);
3. real sign-up → `pending` profile + status card;
4. **pending buyer checkout refused** — HTTP 403 `buyer_not_verified`;
5. sign-out / sign-in round-trip;
6. SUPER_ADMIN signs in, `/admin/buyers` lists the applicant, **Approve** flips
   the row to verified (server action under the staff session);
7. buyer sees *Verified business account*; **attributed checkout persists**
   (`persisted=supabase`, order carries `customer_id` + `owner_key` + items);
8. no uncaught page errors.

The workflow caught and drove two fixes before acceptance (recorded in the
evidence file): bundled catalogue ids silently dropped every `order_items` line
(non-uuid → FK cast), and attributed orders were inserted through the stateless
anon client so the `auth.uid()` ownership branch denied them.

**Cleanup:** every created row (orders + items, profiles, auth users) deleted via
`execute_query` after each run; final residue = 0 test orders / 0 test users /
0 profiles (verified by SELECT).

## 5. Regression gates (configured server)

| Gate | Result |
| --- | --- |
| `npm run lint` | clean |
| `npm run typecheck` | clean |
| `npm run test:unit` | 29/29 |
| `npm run build` | clean (account + admin buyers routes present) |
| `scripts/e2e.mjs` | 16/16 |
| `scripts/e2e-admin.mjs` (configured) | 7/8 — the failing check asserts the *unconfigured* database warning; inapplicable on a configured server (8/8 in the unconfigured rebuild cycle, doc 06 procedure, rerun for 02B below) |
| `scripts/e2e-account.mjs` | 14/14 |
| `scripts/run-rls-tests.mjs` | exit 0 — red1 T13.5, red2 T14.15, 02A 86/86, 02A@0007 86/86, 02B 25/25, verifications PASS |

Note: `e2e.mjs` performs a real guest checkout — its `PLK-*` order is deleted in
post-run cleanup the same way (documented here so future runs repeat it).
