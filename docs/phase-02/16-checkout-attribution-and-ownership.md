# 16 — Checkout: Buyer Attribution, Eligibility Gate & Order Ownership

**Phase:** 02B · **Files:** `src/app/api/checkout/route.ts`, `src/app/(storefront)/checkout/page.tsx`, migration 0007 · **Finding addressed:** SEC-02A-003 (order ownership)

## 1. What the checkout API does now

```
POST /api/checkout
body: { customer, items[], ownerKey? }
```

1. **Owner key resolution** — `ownerKey` from the body if it is a valid UUID, otherwise
   `crypto.randomUUID()` server-side. The checkout page keeps a session-stable key in
   `sessionStorage` (`pluck:owner-key`) so repeated checkouts from one browser session
   stay under the same capability.
2. **Buyer attribution & eligibility gate (new)** — with a cookie-aware account client:
   - no session → guest path (`customer_id = null`), exactly as before;
   - session **without** a buyer profile → guest path (e.g. staff browsing the store);
   - session **with** a profile:
     - `verification_status = 'verified'` → `customer_id = profile.id` (attributed order);
     - anything else → **HTTP 403** `{ code: "buyer_not_verified" }` with an honest
       message (wait for approval, contact sales, or sign out to order as a guest).
       The application layer refuses early so the buyer never sees a raw RLS error; the
       `orders_insert` policy independently enforces the same rule at the database.
3. **Persist** — order insert carries `customer_id` (or null) **and** `owner_key`; every
   `order_items` row carries the same `owner_key`. Statuses remain
   `pending_confirmation` / `awaiting_availability` only (no payment, unchanged).
4. **Read-back** — the insert uses a dedicated anon client that tags every request with
   the `X-Owner-Key` header. PostgREST `INSERT … RETURNING` applies SELECT policies, so
   this is what lets an *anonymous* checkout receive its `order.id` back: the extended
   `orders_read_owner` policy matches the header against the row's `owner_key`
   (doc 13 §5). Authenticated buyers read back via their own branch of the same policy.

Everything else (server-side price re-validation, quote conversion for unpriced items,
in-memory fallback when Supabase is unconfigured, response shape) is unchanged.

## 2. Why a client-known owner key

SEC-02A-003: a checkout session must only ever append items to *its own* order. An
anonymous session has no `auth.uid()`, so identity-based policies cannot express "mine".
The owner key is a per-order capability secret: the legitimate session received it (it
generated it), any other session cannot guess a 128-bit UUID, and the database checks
`order_item_parent_allows(order_id, owner_key)` on every item insert. Hosted PostgREST
maps the `X-Owner-Key` header into the `request.headers` JSON GUC — never into a claim
that could be forged into authority it does not have; it only unlocks reading the one
row whose key it already matches.

## 3. Test coverage for this surface

| Layer | Where |
| --- | --- |
| RLS unit (local, real PostgreSQL) | T18.10–T18.16b, T18.19 (suite doc 17) |
| Schema verification | doc 03 checks: policies present & wired to helpers |
| Static | `npm run lint` / `npm run typecheck` clean |
| Browser (workflow) | `scripts/e2e-account.mjs` — pending buyer gets 403 on checkout, verified buyer succeeds |

## 4. Known limitation (pre-existing, out of 02B scope)

Quote rows created for unpriced guest items still use `INSERT … RETURNING` against
`quotes`, whose read policy is staff/authenticated-only — on the hosted API the quote
*row* can fail to persist for anonymous checkouts even though the order and its items
persist correctly (the response's `quoteCount`/`quoteItems` are computed client-side and
remain correct). Guest orders themselves are fixed by the owner-key read-back. A
follow-up (owner key on `quotes`, or dropping the RETURNING) is recorded in doc 20.
