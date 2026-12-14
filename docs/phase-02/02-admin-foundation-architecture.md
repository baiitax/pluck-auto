# Phase 02A — Administration Foundation Architecture

- **Branch:** `feature/phase-02-admin-foundation`
- **Stack:** Next.js 15 App Router (server components first), TypeScript strict, Tailwind 4 brand tokens, Supabase Auth via `@supabase/ssr`, PostgreSQL RLS (migration `0003`).

## 1. Route architecture

```
src/app/
├── layout.tsx                    # Root: fonts, <html>/<body>, global metadata only
├── (storefront)/                 # Route group — URL paths unchanged from Phase 01
│   ├── layout.tsx                # Customer chrome: header, footer, cart drawer,
│   │                             #   mobile nav, toast/cart providers, widgets
│   └── … (page.tsx, shop/, product/, cart/, checkout/, vehicles/, contact/,
│         categories/, brands/, about/, policies/)
├── admin/
│   ├── layout.tsx                # Admin metadata (noindex, admin title template)
│   ├── (auth)/
│   │   ├── layout.tsx            # Centred dark sign-in chrome (no storefront)
│   │   └── login/page.tsx        # /admin/login — Supabase password sign-in
│   └── (panel)/
│       ├── layout.tsx            # Protection + AdminShell (sidebar/topbar)
│       ├── page.tsx              # /admin — operations dashboard
│       ├── products/page.tsx     # read-only catalogue overview (paginated)
│       ├── audit-logs/page.tsx   # read-only bounded audit listing
│       └── buyers|orders|inventory|suppliers|pricing|reports|staff|settings/
│                                 # honest "pending module" states (Phase 02B+)
├── api/                          # Phase 01 APIs unchanged
├── middleware.ts                  # Cookie gate for /admin/:path*
└── sitemap.ts / robots.ts / not-found.tsx / icons
```

**Layout separation:** storefront chrome moved from the root layout into the
`(storefront)` route group, so no admin route can inherit the customer header,
footer, cart, mobile bottom nav or support widgets. Route groups do not change
URLs — every Phase 01 route is byte-identical from the client's perspective
(verified by `scripts/e2e.mjs`, 16/16).

## 2. Request flow for an admin page

```
Browser → GET /admin/products
  ① middleware.ts      : session cookie present?  no → 307 /admin/login?next=…
  ② (panel)/layout.tsx : requireStaff() → getCurrentStaff()
       · Supabase unconfigured → AdminShell(identity=null) + page warning
       · no session            → redirect /admin/login
       · authenticated, no staff role / inactive → 403 AccessDenied (no shell)
       · active staff          → AdminShell(identity, roles, permissions)
  ③ page.tsx           : guardPage("products.read")
       · missing_permission → 403 AccessDenied with required permission
       · ready              → data queries under the user's own session
  ④ PostgreSQL RLS     : migration 0003 policies filter every query
       (has_staff_permission()/is_active_staff() SECURITY DEFINER helpers)
```

Identity, roles and permissions are resolved from the database on **every
request** — never from client state, never from a JWT claim the client controls.

## 3. Modules

| Module | Path | Responsibility |
|---|---|---|
| Permissions matrix | `src/lib/admin/permissions.ts` | Self-contained roles/permissions/`hasPermission`/`canAssignRole` — single source of truth mirrored in SQL |
| Auth | `src/lib/admin/auth.ts` | `getCurrentStaff`, `requireStaff`, `requirePermission`, cookie-aware `createAdminServerClient` (`@supabase/ssr`) — **anon key only, no service-role key** |
| Page guard | `src/lib/admin/page-access.ts` | `guardPage()` → ready / unconfigured / denied / redirect |
| Dashboard service | `src/lib/admin/dashboard.ts` | Parallel real queries, supplier panel build, bounded audit read (limit 20), honest error surfacing |
| Metrics | `src/lib/admin/metrics.ts` | Pure `computeDashboardMetrics()` — unit-tested KPI math, `"not_configured"` markers for unbuilt modules |
| Middleware | `src/middleware.ts` | First gate: cookie presence → login redirect |

## 4. Dashboard data path (no fake data)

- **Unconfigured:** `getDashboardData()` returns `{source:"unconfigured"}` →
  `DatabaseWarning` + KPI grid where every card reads **"Not configured"**.
  The bundled seed catalogue is *never* queried for admin metrics.
- **Configured:** eight parallel selects under the staff session →
  `computeDashboardMetrics()` → KPI cards, product intelligence panel,
  supplier panel, recent activity (max 20 audit rows).
- **Query failure:** `{source:"error"}` → `ErrorState` with the real message
  and a retry link — no substitution with sample data.
- **Unbuilt modules** (B2B orders, buyer applications, inventory alerts) keep
  the explicit `"not_configured"` marker instead of a fabricated `0`.

## 5. Admin design system

Reuses Phase 01 tokens only (no new dependencies): `brand` forest greens,
`gold` accents, `ink` neutrals, `surface`/`surface-warm`, `border-subtle`,
`shadow-card`, `font-display`/`font-body`.

- Desktop-first shell: collapsible icon sidebar (264px ⇄ 72px), mobile drawer
  under `lg`, sticky top bar with breadcrumbs, notification popover (honest
  empty state), staff avatar + role indicator, sign-out.
- Components: `PageHeader` (breadcrumbs/title/description), `Panel`, `KpiCard`,
  `StatusBadge`, `PendingModule`, `DatabaseWarning`, `AccessDenied`,
  `ErrorState`, `EmptyState`, skeletons.
- No glassmorphism, no decorative gradients/animations; reduced-motion support
  inherited from `globals.css`.

## 6. Dependencies

- Added: `@supabase/ssr` (official cookie session bridge for App Router —
  required for server-side session verification; nothing else added).
- Reused: `@supabase/supabase-js`, `zod`, existing UI primitives, Tailwind
  tokens, Playwright (dev) for both e2e suites, `node:test` + `tsc` for the
  dependency-free unit suite.

## 7. Explicitly out of scope (Phase 02A)

Buyer verification, buyer portal, product CRUD, inventory movements, stock
reservation, procurement, order workflow, payments, financial reconciliation,
live supplier APIs, notifications, deployment — all represented only as
labelled pending states.
