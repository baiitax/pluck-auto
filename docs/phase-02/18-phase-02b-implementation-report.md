# 18 — Phase 02B Implementation Report

**Scope executed:** buyer verification & business approval, `/account/*` buyer surface,
navbar Log in / Sign up, `/admin/buyers` queue, checkout attribution + ownership
(SEC-02A-003), auth-config for buyer signup · **Gate:** doc 12 ACCEPTED (20/20) before
any 02B work · **Migration:** `0007_b2b_buyer_verification.sql` (0004–0006 are the 02A
forward-only correctives; the prompt's nominal "0004" for 02B was renumbered 0007).

## 1. Shipped files

### Database
- `supabase/migrations/0007_b2b_buyer_verification.sql` — buyer verification columns +
  constraint + index, `assertBuyerEligibleForCommercialOrdering`,
  `order_item_parent_allows`, `orders.owner_key` / `order_items.owner_key`, rewritten
  `orders_insert` + `order_items_insert`, extended `orders_read_owner`,
  `customer_profiles_admin_read` / `_verify`, verification guard trigger,
  `record_audit`.
- `supabase/tests/phase-02b-rls-test.sql` — T18.x suite (25 checks).
- `supabase/tests/03-buyer-verification.sql` — static/behavioural verification (13 OK).
- `supabase/tests/phase-02a-rls-test.sql` — owner_key-aware fixture capture + T14.16
  dynamic on column existence (pre-0007 phases keep their red choreography).
- `scripts/run-rls-tests.mjs` — Phase D (+0007 → 02A re-run → 02B suite → 03
  verification), parameterised suite/verify paths, lowercase-safe pass-id regex.

### Storefront (buyer surface)
- `src/lib/supabase/account.ts` — cookie-aware account client + `getCurrentBuyer()`.
- `src/middleware.ts` — `/account/:path*` gate (login/signup public), admin gate intact.
- `src/app/(storefront)/account/{login,signup}/page.tsx`, `src/app/(storefront)/account/page.tsx`.
- `src/components/account/{login-form,signup-form,sign-out-button}.tsx`.
- `src/components/navigation/site-header.tsx` — desktop + mobile Log in / Sign up links.
- `src/app/(storefront)/checkout/page.tsx` — session-stable `ownerKey` in the payload.
- `src/app/api/checkout/route.ts` — attribution, eligibility 403, owner-key stamping,
  `X-Owner-Key` read-back client.

### Admin
- `src/app/admin/(panel)/buyers/page.tsx` — real queue (replaces placeholder).
- `src/app/admin/(panel)/buyers/actions.ts` — `decideBuyer` server action.
- `src/components/admin/buyer-decision-form.tsx` — row controls.

### Config
- Hosted GoTrue: `disable_signup=false`, `mailer_autoconfirm=true` via connector
  `update_auth_config` (all other settings preserved verbatim).

## 2. Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| Local RLS harness (phases A–D) | **exit 0 — ALL PHASES BEHAVED AS EXPECTED** | `evidence/rls-local-summary.json` |
| 02A suite after 0007 | 86/86 (no regression) | `evidence/rls-green-post-0007.log` |
| 02B suite T18.x | 25/25 | `evidence/phase-02b-rls-suite.log` |
| Schema verification (02 + 03) | PASS (12 + 13 checks) | `evidence/schema-verification.txt`, `evidence/buyer-verification-schema.txt` |
| `npm run lint` | clean | — |
| `npm run typecheck` | clean | — |
| `npm run test:unit` | 29/29 | — |
| `npm run build` | clean; `/account*` + `/admin/buyers` routes present | — |
| `scripts/e2e.mjs` (storefront) | 16/16 | — |
| `scripts/e2e-admin.mjs` (configured server) | 7/8 — the single failure is the *unconfigured-warning* check, inapplicable on a configured server (8/8 in the unconfigured rebuild cycle, per doc 06 procedure) | — |
| Unauthenticated `GET /account` | 307 → `/account/login` | curl during acceptance |

## 3. Key decisions

1. **Interpretation without blocking:** navbar Log in/Sign up are storefront *buyer*
   links → `/account/*`. Staff signup stays forbidden (doc 13/14).
2. **App gate mirrors DB gate:** checkout refuses unverified attributed orders with a
   human-readable 403; RLS remains authoritative (T18.12 proves the DB half).
3. **Owner key, not identity, for guests:** anonymous sessions have no `auth.uid()`;
   the per-order capability key + `X-Owner-Key` read-back makes hosted
   `INSERT … RETURNING` work without widening any policy (T18.19).
4. **`orders_read_owner` extended, not replaced:** dropping its 0003 branches broke
   T14.10 (attributed-customer read) — caught by the harness re-run and fixed by
   merging the header branch into the existing predicate.
5. **Header GUCs are JSON on PG14+:** `request.headers.x-owner-key` is invalid
   (hyphens) — policies read `current_setting('request.headers', true)::json->>'x-owner-key'`.

## 4. Deferrals (tracked in doc 20)

- Quote-row persistence for anonymous checkouts (pre-existing RETURNING limitation).
- Paginated buyer roster (bounded at 200 rows for now).
- Buyer-side profile *editing* (only resubmit-from-rejected is wired).
