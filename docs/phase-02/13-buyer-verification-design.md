# 13 — B2B Buyer Verification & Business Approval (Design)

**Phase:** 02B · **Migration:** `supabase/migrations/0007_b2b_buyer_verification.sql` · **Gate:** doc 12 (Phase 02A security acceptance) reads ACCEPTED; this document records the design that 0007 implements.

## 1. Problem

Phase 01/02A established verified-buyer B2B ordering as a standing decision: commercial
orders are placed by *verified businesses*, while guest/retail checkout stays open for
everyone. The database had no notion of a buyer's verification state, and order ownership
(SEC-02A-003) had no column-level enforcement. Phase 02B closes both.

## 2. Verification state machine

`customer_profiles.verification_status` (new column, constraint-checked):

```
unverified ──submit──▶ pending ──approve──▶ verified        (terminal for clients)
                          │  ▲                  │
                          │  └──resubmit────────┘ (rejected buyers may re-apply)
                          └──reject──▶ rejected
```

| Transition | Who | Mechanism |
| --- | --- | --- |
| *(insert)* → `unverified`/`pending` | the buyer themselves | RLS `customer_profiles_self_write` (`auth.uid()` match) + guard trigger allows |
| `pending` → `verified` | staff holding **buyers.verify** | RLS `customer_profiles_admin_verify` + guard trigger |
| `pending` → `rejected` | staff holding **buyers.verify** | same |
| `rejected`/`unverified` → `pending` | the buyer (resubmit) | self policy + guard trigger allows |
| anything → `verified`/`rejected` by a client | — | **refused** (trigger raises; RLS cannot express column transitions) |

Supporting columns: `company_name`, `rc_number`, `business_address`,
`verification_note`, `verification_submitted_at`, `verified_by` (staff profile id),
`verified_at`, plus check constraint `chk_buyer_verified_requires_company`
(`verified ⇒ company_name IS NOT NULL`) and an index on `verification_status` for the
admin queue.

## 3. The guard trigger (why RLS alone is not enough)

RLS `WITH CHECK` predicates see the *new row* but cannot compare it against the *old row*
or inspect the caller's permissions per-column. A buyer holding
`customer_profiles_self_write` could therefore set `verification_status = 'verified'` on
their own row unless something else intervenes.

`customer_profiles_verification_guard` (BEFORE INSERT OR UPDATE) enforces:

- client roles (`anon`, `authenticated`, anything present in the JWT claims) may only
  write `unverified`/`pending` — never `verified`/`rejected`;
- transitions **into** `verified`/`rejected` require
  `has_staff_permission(auth.uid(), 'buyers.verify')` — evaluated live, so the BUYER_MANAGER
  session that runs the admin approve action passes, and a forged claim does not;
- trusted paths are bypassed: no JWT claim at all (SQL editor / psql) or
  `request.jwt.claim.role = 'service_role'`.

The role is read from `request.jwt.claims` (JSON, PostgREST v9+ on PG14+) with a fallback
to the legacy flattened `request.jwt.claim.role`, so the same trigger works on hosted
Supabase and in the local harness.

## 4. Commercial-ordering eligibility

```sql
assertBuyerEligibleForCommercialOrdering(uuid) → boolean  -- SECURITY DEFINER
```

Answers "does a `verified` profile row exist for this customer id?" with a pinned
`search_path`, executed as the caller. It is granted to `anon`, `authenticated` and
`service_role` **because RLS policies call it under the invoking role** (SEC-02A-005
lesson: policy-called helpers must be executable by the roles the policy serves). It
reads `customer_profiles` as its owner, so subquery RLS cannot recurse.

`orders_insert` (rewritten in 0007):

```text
status ∈ (pending_confirmation, awaiting_availability)
AND (
  customer_id IS NULL                                    -- guest/retail, unchanged
  OR (customer_id owned via auth.uid()                    -- attribution
      AND assertBuyerEligibleForCommercialOrdering(customer_id))  -- verified only
)
```

Application layer mirrors the rule with an honest 403 (`buyer_not_verified`) instead of a
generic RLS error — see doc 16.

## 5. Order ownership (SEC-02A-003)

| Object | Change |
| --- | --- |
| `orders.owner_key` | `uuid NOT NULL DEFAULT gen_random_uuid()` — a 128-bit capability secret known to the checkout session |
| `order_items.owner_key` | `uuid` (nullable for legacy rows) |
| `order_item_parent_allows(order_id, owner_key)` | SECURITY DEFINER: parent order is **open** *and* `owner_key` matches |
| `order_items_insert` WITH CHECK | rewritten to call the helper (replaces the 0006 state-only guard; the state-only function `order_parent_is_open` is retained for schema verification) |

Appending items to an order now requires both facts a legitimate checkout session has
(the order id and its owner key) and never the facts another session has. The 0006
closed-order guarantee is preserved (key mismatch *or* state closure denies).

`orders_read_owner` is **extended** (never replaced): the 0003 definition already let the
attributed customer and `orders.read` staff read a row, while guest rows were
staff-only — which made PostgREST `INSERT … RETURNING` fail for anonymous checkout.
The third branch lets a caller who presents the row's `owner_key` in the
`X-Owner-Key` request header read it (headers arrive as the `request.headers` JSON GUC on
PG14+; the legacy dotted header GUC names are invalid there). Unguessable key ⇒ no
information leak.

## 6. Staff RLS for the queue

- `customer_profiles_admin_read` — `SELECT` for `buyers.read` (whole roster, badge display).
- `customer_profiles_admin_verify` — `UPDATE` for `buyers.verify` (USING + WITH CHECK).

No new permission keys are introduced: `buyers.read` / `buyers.verify` already exist in
migration 0003 (17 keys / 69 grants unchanged — enforced by doc 03 verification).

## 7. Audit helper

`record_audit(action, entity_type, entity_id, before, after)` — SECURITY DEFINER,
pinned search_path, actor = `auth.uid()`, `EXECUTE` granted to `authenticated` +
`service_role` and **revoked from `anon`** (client roles hold no `audit_logs` INSERT
grant by design; the append-only trigger still protects rows afterwards).

## 8. Rejected alternatives

| Alternative | Why rejected |
| --- | --- |
| Self-serve `verified` via profile update | RLS cannot gate column transitions; trigger added instead |
| Service-role only approval (app server) | Admin UI runs under the staff session; RLS+trigger give defence in depth without a service key |
| Blocking guest checkout for signed-in users | Guest path (`customer_id NULL`) is a standing retail decision; only *attributed* orders are gated |
| Dropping `orders_read_owner` for a header-only policy | Would regress 0003's customer/staff read paths (proved by T14.10) |
| Email-delivered verification codes | No SMTP on the project; admin business verification is the real gate (see doc 14) |
