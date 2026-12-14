# Phase 02A — Security & Authorization

## 1. Authentication

- **Provider:** Supabase Auth (email + password), bridged to Next.js server
  components through `@supabase/ssr` httpOnly cookies (`src/lib/admin/auth.ts`).
- **Session verification:** `supabase.auth.getUser()` on every request — the
  JWT is validated server-side; client-supplied identity is never trusted.
- **No public registration:** the login screen exposes no signup control, and
  no API route creates users. Credentials are never pre-filled or defaulted.
- **Logout:** `SignOutButton` clears the Supabase session and redirects to
  `/admin/login`.
- **Expiration:** an expired/invalid session yields `unauthenticated` →
  redirect to login (middleware also bounces cookie-less requests before any
  admin code renders).
- **Key handling:** the admin server client uses the publishable anon key
  only. `SUPABASE_SERVICE_ROLE_KEY` (when configured) stays in server-only
  env and is never imported by any component in `src/components/**`.

## 2. Authorization model

Two cooperating layers — application guards and database RLS:

```
requireStaff()        → identity + active staff + roles (DB lookup per request)
requirePermission(p)  → explicit permission check against the role matrix
guardPage(p?)         → page-level wrapper (ready | unconfigured | denied)
RLS has_staff_permission(p) → database-enforced, independent of app code
```

### Permission keys (15)

`admin.settings`, `products.read/write`, `suppliers.read/write`,
`inventory.read/write`, `orders.read/write`, `buyers.read/verify`,
`pricing.read/approve`, `reports.read`, `audit.read`, `staff.read/manage`.

### Role matrix (source of truth: `src/lib/admin/permissions.ts`,
mirrored in migration `0003`; parity enforced by unit test)

| Role | Grants |
|---|---|
| **SUPER_ADMIN** | all 17 permissions (incl. `staff.manage`) |
| **ADMIN** | all except `staff.manage` (the restricted action) |
| **INVENTORY_MANAGER** | products.read, inventory.read/write, reports.read |
| **ORDER_MANAGER** | products.read, orders.read/write, reports.read |
| **BUYER_MANAGER** | products.read, buyers.read/verify, orders.read, reports.read |
| **PROCUREMENT_MANAGER** | products.read, suppliers.read/write, inventory.read, reports.read |
| **FULFILMENT_MANAGER** | products.read, orders.read/write, inventory.read, reports.read |
| **FINANCE_VIEWER** | products.read, pricing.read, orders.read, reports.read (**no** pricing.approve) |
| **AUDITOR** | all `*.read` permissions incl. audit.read/staff.read — **zero** write/verify/approve permissions |

### Escalation controls

- `staff_role_assignments` has **no client-side write path at all** (no
  INSERT/UPDATE/DELETE policies for `anon`/`authenticated`; write grants
  revoked). Assignments happen only through trusted server processes holding
  the service role → self-assignment of SUPER_ADMIN is impossible.
- `canAssignRole(actorRoles, targetRole)` encodes the policy for future
  assignment workflows: only SUPER_ADMIN may grant SUPER_ADMIN; only
  SUPER_ADMIN/ADMIN may grant other roles (unit-tested).
- A user with **no staff role** receives the 403 screen — authenticated ≠
  authorized.

## 3. RLS policy inventory (migration 0003)

### New tables

| Table | SELECT | INSERT/UPDATE/DELETE |
|---|---|---|
| `staff_profiles` | own row (`auth.uid()`) **or** `has_staff_permission('staff.read')` | none for clients (grants revoked) |
| `staff_roles` | `is_active_staff()` | none |
| `staff_role_assignments` | own rows **or** `staff.read` | none (anti-escalation) |
| `role_permissions` | `is_active_staff()` | none |
| `audit_logs` | **no policies** (service role only) | none + `BEFORE UPDATE OR DELETE` trigger makes it append-only for every role |

### Hardened Phase 01 policies (baseline weaknesses W1–W7)

| Table | Change | Storefront impact |
|---|---|---|
| `products` | public SELECT restricted to `publication_status <> 'draft'`; drafts visible only with `products.read` | none — storefront never displayed drafts (audited) |
| `product_identifiers` | `supplier_sku` rows staff-only; part numbers stay public | none — storefront does not query this table |
| `inventory_balances` | staff with `inventory.read` only | none — availability is published on `products.availability` |
| `orders` | SELECT owner-or-staff; INSERT only in `pending_confirmation`/`awaiting_availability`; **no client UPDATE/DELETE** | guest checkout preserved; commercial states (confirmed/paid/shipped) are unreachable from clients — enforces "no payment state for new B2B orders" |
| `order_items` | SELECT tied to owner/staff | none — storefront does not read order rows |
| `quotes`, `quote_items` | SELECT staff-only | none — storefront only inserts |
| `compatibility_requests` | SELECT staff (`orders.read`) only; public INSERT preserved | none — storefront only inserts |
| `supplier_products`, `supplier_price_history` | staff (`suppliers.read`) only (public read was already denied) | none |

Preserved intentionally: public reads of published/awaiting products, vehicle/
category/brand reference data, supplier **name** display (no cost data),
guest checkout inserts, self-scoped customer profiles/carts/vehicles.

### SECURITY DEFINER functions

| Function | Why definer | Hardening |
|---|---|---|
| `is_active_staff()` | policies on staff tables must read staff state without re-entering RLS on those same tables (policy→table→policy recursion) | `search_path = public` fixed; `STABLE`; no args; `EXECUTE` revoked from `PUBLIC`/`anon`; granted to `authenticated`, `service_role` only |
| `has_staff_permission(text)` | same recursion avoidance for permission checks inside policies | same as above; permission key is compared to seeded rows — no dynamic SQL |
| `staff_permission_keys()` | lets the app load a staff member's permission set in one non-recursive read | same as above |
| `audit_logs_append_only()` | trigger function (not SECURITY DEFINER) raising on UPDATE/DELETE | plain plpgsql, no search_path dependency |

No dynamic SQL is used anywhere in the helpers; no function accepts a role
name as input (roles are always resolved from `auth.uid()`).

## 4. Route protection

1. **Middleware** (`src/middleware.ts`): `/admin/*` except `/admin/login`
   requires a Supabase session cookie (`*-auth-token`), else 307 → login with
   `?next=` return path.
2. **Panel layout**: authoritative `requireStaff()` — redirect (no session),
   403 screen (not staff / inactive / lookup error), warning shell
   (unconfigured), or full shell (active staff).
3. **Pages**: `guardPage(permission)` for permission-gated areas
   (`products.read`, `audit.read`).
4. **Database**: RLS as above — even a compromised app server without the
   service key cannot read staff/audit data.

## 5. Secrets & data exposure

- No service-role key, session cookie or customer data appears in client
  bundles, API responses or logs (admin pages return only aggregate counts
  and staff-scoped fields).
- Admin responses omit sensitive columns (`raw_payload`, supplier cost,
  `before_state/after_state` beyond the audit page's bounded listing).
- `robots: noindex, nofollow` on all admin routes; admin paths excluded from
  `sitemap.ts` (storefront-only).

## 6. Bootstrap procedure — first SUPER_ADMIN (trusted process only)

There is **no** public admin registration endpoint and **no** default
administrator. Assign the first SUPER_ADMIN out-of-band:

1. Apply migrations `0001`–`0003` (Supabase SQL editor or `supabase db push`).
2. In the Supabase **Authentication** admin, create the staff member's user
   (email + strong password, confirm email). *This creates an `auth.users`
   row only — it grants no application access.*
3. In the SQL editor (service-role context), create the staff profile and
   role assignment:

```sql
insert into staff_profiles (auth_user_id, full_name, email, is_active)
select id, 'Full Name', 'staff@example.com', true
from auth.users where email = 'staff@example.com';

insert into staff_role_assignments (staff_profile_id, role_id)
select sp.id, sr.id
from staff_profiles sp
join staff_roles sr on sr.name = 'SUPER_ADMIN'
where sp.email = 'staff@example.com'
  and not exists (
    select 1 from staff_role_assignments a
    where a.staff_profile_id = sp.id
  );
```

4. Sign in at `/admin/login`. Every subsequent role change must go through a
   `staff.manage` holder via the service role and will be recorded in
   `audit_logs` once write operations ship.

## 7. Known limitations (security)

- Cookie-presence middleware is a convenience gate only; authority lives in
  the layout/page/RLS chain (documented in code).
- Rate limiting / brute-force protection on login is delegated to Supabase
  Auth settings — must be enabled in the project (out of repo scope).
- `supabase/tests/phase-02a-rls-test.sql` codifies the RLS acceptance tests
  but **was not executed in this environment** (no database attached) — run it
  against a provisioned project before production use.
