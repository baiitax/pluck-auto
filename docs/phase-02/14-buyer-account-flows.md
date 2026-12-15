# 14 — Buyer Account Flows (Signup, Sign-in, Account Area)

**Phase:** 02B · **Routes:** `/account`, `/account/login`, `/account/signup` · **Navbar:** Log in / Sign up links in the storefront header.

## 1. Surfaces

| Surface | File | Kind | Purpose |
| --- | --- | --- | --- |
| Navbar (desktop) | `src/components/navigation/site-header.tsx` | client | `Log in` (text pill) + `Sign up` (outline pill) between contact and cart |
| Navbar (mobile drawer) | same | client | Log in / Sign up row under the nav list |
| Sign-in | `src/app/(storefront)/account/login/page.tsx` + `src/components/account/login-form.tsx` | server + client | email/password sign-in |
| Sign-up | `src/app/(storefront)/account/signup/page.tsx` + `src/components/account/signup-form.tsx` | server + client | business registration → `pending` profile |
| Account home | `src/app/(storefront)/account/page.tsx` | server | verification status, business profile, buyer-scoped order history |
| Sign out | `src/components/account/sign-out-button.tsx` | client | clears session, returns to store |

There is deliberately **no staff registration anywhere in this area** — administrators are
provisioned through the doc 03 §7 bootstrap; staff sign in at `/admin/login`.

## 2. Session plumbing

- Browser side: `@supabase/ssr` `createBrowserClient` (same pattern as the admin login
  form) — sign-in/sign-up write httpOnly `auth-token` cookies.
- Server side: `src/lib/supabase/account.ts` → `createAccountServerClient()` mirrors
  `src/lib/admin/auth.ts:createAdminServerClient()` (cookie-aware `createServerClient`,
  `getAll`/`setAll` over `next/headers` cookies).
- `getCurrentBuyer()` resolves the session and the buyer's `customer_profiles` row on
  every account request — identity and verification status are never read from the client.
- The stateless anon client (`src/lib/supabase/server.ts`) remains for catalogue/guest
  paths and is untouched.

## 3. Middleware gate

`src/middleware.ts` now matches `/admin/:path*` **and** `/account/:path*`:

- `/admin/*` (except `/admin/login`) → redirect `/admin/login?next=…` without an
  `auth-token` cookie (unchanged Phase 02A behaviour);
- `/account/*` (except `/account/login`, `/account/signup`) → redirect
  `/account/login?next=…` the same way;
- both areas treat *cookie presence* as a cheap first gate only — authoritative
  identity/status checks run per request server-side (defence in depth, as documented
  for admin in doc 02).

Verified live: `GET /account` unauthenticated → **307** to `/account/login`
(`e2e-account` check; also visible via curl during acceptance).

## 4. Sign-up flow

1. Form collects full name, phone, work email, password, company name, RC number
   (optional), business address (optional) — zod-validated client-side.
2. `supabase.auth.signUp({ email, password, options.data })`.
3. With a session (auto-confirm on, see §5): insert `customer_profiles`
   (`auth_user_id`, company fields, `verification_status = 'pending'`,
   `verification_submitted_at = now`) **under the new user's own session** — the
   `self_write` policy requires `auth_uid()` match and the guard trigger allows only
   `pending`, so the client cannot choose any other state.
4. Redirect `/account` → status card shows **Verification in progress**.
5. If auto-confirm were off: an honest "confirm your email" panel is shown instead
   (code path exists; config keeps it off-ship).

Duplicate email → surfaced as an existing-account message; duplicate profile
(`23505` on `auth_user_id`) → surfaced honestly without creating anything else.

## 5. Auth configuration (hosted, project `ofawvngsneatjwjmiust`)

Updated through the connector `update_auth_config` (SQL cannot change auth config):

| Setting | Before | After | Why |
| --- | --- | --- | --- |
| `disable_signup` | `true` | **`false`** | buyer self-registration must exist |
| `mailer_autoconfirm` | `false` | **`true`** | no SMTP on the project — confirmation emails would dead-end; accounts activate immediately |
| everything else (site_url, jwt_exp 3600, refresh rotation, phone off, …) | — | unchanged | preserved verbatim from `get_auth_config` |

**Why auto-confirm is acceptable:** email confirmation is an anti-abuse mechanism, not the
business gate. The real gate is admin verification of company details (doc 13) — an
unconfirmed-but-active account still cannot place a commercial order until approved.
Staff signup remains impossible (no staff-facing registration path exists at all).

## 6. Account home

- Status card per state: verified (green), pending (gold), rejected (red, shows the
  reviewer's note), unverified (neutral).
- Business profile panel: company, contact, RC, address, submitted/verified dates.
- Order history: `orders` filtered to `customer_id = own profile id` in the query
  (buyer-scoped by construction), newest 25, human statuses.
- Unconfigured environment → honest warning card; signed-out → middleware redirect.

## 7. Session lifecycle notes

- Sign-out: `signOut()` then `router.push('/')` + refresh.
- `next` parameter on login honours deep links (`/account`, admin stays separate).
- Already-signed-in visitors hitting login/signup are redirected to `/account`.
