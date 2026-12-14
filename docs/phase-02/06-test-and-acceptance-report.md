# Phase 02A — Test & Acceptance Report

Environment: workspace sandbox, Node v20.20.2, **no Supabase credentials
configured** (behaviour under this condition is itself an acceptance
requirement — honest warnings, no fabricated data). Production build served
via `next start` on port 3000.

## 1. Automated test results (executed 2026-12-14)

| Suite | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **PASS** — 0 errors |
| ESLint | `npm run lint` | **PASS** — 0 errors, 0 warnings |
| Unit (new) | `npm run test:unit` | **PASS — 28/28** |
| Admin e2e (new) | `node scripts/e2e-admin.mjs` | **PASS — 8/8** |
| Storefront e2e (existing) | `node scripts/e2e.mjs` | **PASS — 16/16** |
| Visual QA (existing) | `node scripts/qa-screenshots.mjs` | **PASS — "No problems detected"** (no overflow, no broken images, no console errors) |
| Production build | `NODE_OPTIONS=--max-old-space-size=1024 npx next build` | **PASS — compiled, 33/33 routes** (21 storefront + 12 admin) |
| Route sweep (curl) | 12 storefront paths | all **200** |
| Admin gate (curl) | `/admin`, `/admin/products`, `/admin/audit-logs`, `/admin/staff` | all **307 → `/admin/login?next=…`** |
| RLS database tests | `supabase/tests/phase-02a-rls-test.sql` | **NOT EXECUTED** — no database attached to this environment. Script provided; must be run against a provisioned project before production. |

### Unit coverage (28 tests)

- **Authorization (10):** all nine roles present; SUPER_ADMIN = all 15
  permissions; ADMIN lacks only `staff.manage`; INVENTORY_MANAGER cannot
  manage staff / write orders / approve pricing; AUDITOR holds zero mutating
  permissions; FINANCE_VIEWER lacks `pricing.approve`; unknown roles/permissions
  fail closed; multi-role union; `hasAnyPermission`; **self-escalation**
  (`canAssignRole`: only SUPER_ADMIN grants SUPER_ADMIN, non-staff denied);
  **SQL ↔ TS matrix parity** (both directions, count-exact).
- **Dashboard metrics (8):** product KPI counts from rows; identifier/fitment
  verification splits; supplier mapping queue + active-supplier derivation;
  staff counts; **`not_configured` never becomes 0**; configured modules pass
  real numbers (incl. 0); inventory rows never leak into product/supplier
  KPIs (hybrid-inventory separation); empty database → honest zeros for
  existing modules + markers for unbuilt ones.
- **Seed integrity (10):** exactly 9 records with each slug once; no seeded
  prices/stock; part numbers verbatim; fitments 5 approximate + 3 unverified +
  0 verified with `206000096aa` excluded; 8 placeholder media rows and none
  for `206000096aa`; 9 pending supplier SKUs + source linkage; **0003
  non-destructive** (forbidden-statement scan + required tables/RLS present);
  `seed.sql` ≡ `0002`; 0001/0002 sanity markers intact.

### Admin e2e coverage (8 checks)

Unauthenticated `/admin` → login; all 10 deep links gated; login shows the
database-connection warning when unconfigured; no registration control; no
pre-filled credentials; storefront keeps its header; admin renders no
storefront cart/chrome; zero uncaught page errors.

### Storefront regression

All 16 Phase 01 checks still pass after the `(storefront)` route-group
restructure and RLS hardening — cart, checkout (reference + no-payment note +
quote conversion), search, vehicle finder, filters, compatibility form,
empty states, console cleanliness.

## 2. Browser evidence (`docs/phase-02/evidence/`)

| File | Shows |
|---|---|
| `01-admin-login-unconfigured.png` | Sign-in screen with honest "Administration is not connected to a database" warning, no registration, no pre-filled credentials |
| `02-admin-unauthenticated-redirect.png` | `/admin` redirected to `/admin/login?next=%2Fadmin` |
| `03-dashboard-db-not-configured.png` | Admin shell (dark sidebar with 11 nav items + "Soon" tags, breadcrumbs, notification area, "Not signed in / Database not configured" identity), gold connection warning, **all 8 KPIs reading "Not configured"**, no-seed-data disclaimer |
| `04-products-db-not-configured.png` | Catalogue overview in the same honest unconfigured state |
| `05-storefront-intact.png` | Phase 01 storefront rendering normally post-restructure |

DOM assertions on the dashboard: `h1 = "Operations dashboard"`,
"Database not connected" present, 16 "Not configured" strings, 11 sidebar
links, disclaimer present.

## 3. Acceptance criteria (§15)

| # | Criterion | Status |
|---|---|---|
| 1 | Administration integrated into the existing Next.js project | ✅ `src/app/admin/**`, no separate app |
| 2 | Storefront continues to function | ✅ 16/16 e2e + visual QA + route sweep 200 |
| 3 | Admin routes protected server-side | ✅ middleware → `requireStaff()` → `guardPage()` → RLS |
| 4 | Staff roles & permissions enforced | ✅ matrix + `requirePermission` + `has_staff_permission` RLS (parity-tested) |
| 5 | No unauthenticated user can access `/admin` | ✅ 307 redirect (curl + 8/8 e2e) |
| 6 | Non-staff authenticated users cannot access `/admin` | ✅ `not_staff` → 403 screen (code path in panel layout; DB-attached test provided) |
| 7 | RLS protects administrative records | ✅ policies in 0003 (no client read/write on staff & audit); DB script **not executed** — see §1 |
| 8 | Existing catalogue records intact | ✅ 10 seed-integrity tests |
| 9 | Dashboard metrics use actual database data | ✅ `getDashboardData()` live queries only; unconfigured → warning, never seed |
| 10 | Missing data explicitly identified | ✅ "Not configured" markers, pending badges, empty states — never fabricated zeros |
| 11 | Keyjoint supplier mappings preserved | ✅ 9 pending `supplier_products` + `source_supplier_id` tested |
| 12 | Supplier availability ≠ Pluck stock | ✅ separate tables, separate panels; metrics test proves inventory never affects supplier KPIs; no client inventory writes |
| 13 | Selling-price ownership reserved to administrators | ✅ no client write path to prices; `pricing.approve` only for ADMIN/SUPER_ADMIN; FINANCE_VIEWER read-only (tested) |
| 14 | No payment processing enabled | ✅ no Paystack/wallet code added; orders unreachable in commercial states via RLS; checkout e2e still asserts "no payment processed" |
| 15 | Audit infrastructure established | ✅ `audit_logs` table, indexes, append-only trigger, staff-only visibility, bounded reads, dashboard + audit pages |
| 16 | Tests & build documented | ✅ this report |
| 17 | All changes on the isolated feature branch | ✅ `feature/phase-02-admin-foundation` (never committed to `main` during development) |
| 18 | No production deployment / hosted DB modification | ✅ nothing deployed; no hosted database touched |

## 4. Diff review (security regression check)

- 15 storefront files moved **without content changes** (`git mv` renames;
  only `src/app/layout.tsx` edited — chrome extraction into
  `(storefront)/layout.tsx`).
- No changes to `src/lib/catalogue|search|pricing`, `use-cart`, Phase 01
  APIs, `uploads/`, `public/brand/`, migrations 0001/0002, seed data files.
- RLS changes only **narrow** existing policies; storefront queries audited
  first (only `products` reads and insert-only flows are used).
- No service-role key references outside `.env.example` docs; no secrets in
  the diff (verified: `git grep` for token patterns before commit).

## 5. Known limitations

See `05-phase-02a-implementation-report.md` §7. Headline: no live database in
this environment (RLS script provided but not executed); buyer-verification
gate completes with the Phase 02B buyer module; audit writes begin with the
first Phase 02B write operation.

## 6. Remaining work (next phases)

1. Phase 02B: buyer organisations + verification workflow (enforce
   verified-buyer-only commercial ordering end-to-end).
2. Order management workflow + fulfilment states (service-role transitions,
   audit events).
3. Inventory module (locations, movements, reservations) under the locked
   hybrid model.
4. Supplier mapping review UI + procurement observations.
5. Admin-controlled pricing workflow with approval history.
6. Staff management UI (still service-role bootstrap until then).
7. Attach a Supabase project: run 0001–0003 + `phase-02a-rls-test.sql`,
   provision the first SUPER_ADMIN per `03-…md` §6.

## 7. How to run everything

```bash
npm run lint && npm run typecheck        # static gates
npm run test:unit                        # 28 unit tests (no server needed)
npm run build && npm run start           # production server on :3000
npm run test:admin                       # 8 route-protection checks
npm run test:e2e                         # 16 storefront checks
npm run test:visual                      # screenshot/overflow/console QA
```

## 8. Commit SHA

- Implementation + this report: **`0f01071`** —
  `Phase 02A: admin foundation, operational dashboard, security hardening`
  on `feature/phase-02-admin-foundation` (parent: `099d611` on `main`).
- SHA-recording follow-up commit: see `git log` tip of the branch.
