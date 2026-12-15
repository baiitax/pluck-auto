# 15 — Admin Buyers Verification Queue

**Phase:** 02B · **Route:** `/admin/buyers` · **Gates:** `buyers.read` (view) · `buyers.verify` (decide)

## 1. What shipped

Replaces the Phase 02A `PendingModule` placeholder with the real queue:

| File | Role |
| --- | --- |
| `src/app/admin/(panel)/buyers/page.tsx` | server component: guard → bounded read → queue table |
| `src/app/admin/(panel)/buyers/actions.ts` | `'use server'` action `decideBuyer(formData)` |
| `src/components/admin/buyer-decision-form.tsx` | client row controls (note field, Approve, Reject) |

## 2. Access control chain

1. **Page:** `guardPage("buyers.read")` — unauthenticated → redirect to `/admin/login`,
   missing permission → `AccessDenied` (with the permission key), unconfigured →
   `DatabaseWarning` (same conventions as every panel page, doc 05).
2. **Read:** `createAdminServerClient()` (cookie-aware staff session) →
   `customer_profiles` select under RLS policy `customer_profiles_admin_read`
   (`has_staff_permission('buyers.read')`). A signed-in non-staff session reads zero rows.
3. **Decide:** server action first calls `requirePermission("buyers.verify")`, then
   updates **only rows still `pending`** (`.eq('verification_status','pending')`).
4. **Database (authoritative):**
   - RLS `customer_profiles_admin_verify` (USING + WITH CHECK on `buyers.verify`);
   - the verification guard trigger re-checks `has_staff_permission(auth.uid(),'buyers.verify')`
     on any transition into `verified`/`rejected` (doc 13 §3).

   Two independent layers — bypassing the UI (direct PostgREST call with a session that
   lacks the permission) is still refused, which is exactly what T18.7b/T18.8 prove.

## 3. Queue behaviour

- Rows sorted **pending → unverified → rejected → verified**, newest submission first.
- Decision controls render **only on pending rows**; decided rows show the status badge,
  decision timestamp and any note (read-only — no re-decide path, resubmission comes
  from the buyer side and flips the row back to `pending`).
- Approve writes `verified`, `verified_at`, `verified_by` (approving staff profile id
  from the session identity — never client-supplied) and the optional note.
- Reject writes `rejected` + note (defaults to "Rejected during review." when empty).
- Success/failure surfaces inline on the row (server action result); the page is
  `revalidatePath`d after every decision.
- Header counts: pending awaiting decision, verified total.

## 4. What is intentionally absent

- No bulk approve/reject (each decision is explicit and attributable).
- No edit of buyer-submitted fields (corrections are the buyer's job — resubmit).
- No deletion of profiles (audit trail + order history reference them).
- No service-role key anywhere in this module — everything runs under the staff session
  so RLS actually applies to the reads.
