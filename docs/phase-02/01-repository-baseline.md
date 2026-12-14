# Phase 02A — Repository Baseline Report

- **Repository:** https://github.com/baiitax/pluck-auto
- **Baseline branch:** `main` @ `099d611` ("Styling fix + visual enhancements")
- **Feature branch:** `feature/phase-02-admin-foundation`
- **Inspected:** 2026-12-14 (pre-edit inspection, before any Phase 02A file changes)

## 1. Current architecture

| Layer | Implementation |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19, strict TypeScript (`tsc --noEmit`) |
| Styling | Tailwind CSS 4 (`@theme` tokens in `src/styles/globals.css`): brand greens 50–950, golds, ink neutrals, `surface`/`surface-warm`/`border-subtle`, `--font-sora`/`--font-inter` via `next/font`, `shadow-card`, `radius-card: 14px` |
| Forms/validation | React Hook Form + Zod (`src/lib/validation/schemas.ts`: compatibility, contact, checkout schemas) |
| Animation/UI | Framer Motion (selective), Lucide icons, custom primitives in `src/components/ui/` |
| Data | Bundled seed catalogue (`src/data/seed-products.ts`, `src/data/catalogue.ts`) with optional Supabase (`src/lib/supabase/{client,server,repository}.ts`) — **no credentials in this environment**; repository falls back to seed |
| Persistence | In-memory fallbacks inside API routes (`/api/checkout`, `/api/requests`) when Supabase is unconfigured |
| Database | PostgreSQL via Supabase migrations `0001_initial_schema.sql` (22 entities + RLS) and `0002_seed_catalogue.sql` (reference data + 9 Keyjoint records); `supabase/seed.sql` mirrors 0002 |
| Testing | Playwright-driven scripts: `scripts/e2e.mjs` (16 storefront checks), `scripts/qa-screenshots.mjs` (visual/overflow/console QA). No unit-test framework installed. |
| Quality gates | `npm run lint` (ESLint flat config), `npm run typecheck`, `NODE_OPTIONS=--max-old-space-size=1024 npx next build` |

## 2. Existing capabilities (verified in source, not from README)

- Full storefront: `/`, `/shop` (URL-state filters/sort/pagination), `/product/[slug]`, `/cart`, `/checkout` (NGN, quote conversion for unverified prices, **no payment processing**), `/vehicles` (+make/model), `/categories` (+slug), `/brands` (+slug), `/contact`, `/about`, `/policies/*`, `/sitemap.xml`, `/robots.txt`, 404.
- APIs: `POST /api/checkout` (server-side price re-validation, `PLK-YYYYMMDD-XXXX` refs, memory fallback), `POST /api/requests` (compatibility/contact/newsletter, memory fallback).
- 9 seed products, publication `awaiting_verification`, `price_status = 'unavailable'`; `206000096AA` has no media; JMC/HONGQI records are `kind:"vehicle"` landing visuals.
- Brand assets derived from `uploads/Logo.png` (never modified); watermark overlay component.
- Root `src/app/layout.tsx` currently renders storefront chrome (SiteHeader, SiteFooter, CartDrawer, MobileBottomNav, Toast/Cart providers, support widgets) around **all** routes — must be restructured so admin does not inherit it.
- Cart persists in `localStorage` (`pluck-cart-v1`); no server-side cart dependency.

## 3. Existing database entities (0001/0002)

Reference: `product_categories`, `product_brands`, `suppliers`, `vehicle_makes`, `vehicle_models`, `vehicle_variants`.
Canonical: `products`, `product_identifiers`, `product_media`, `product_fitments`.
Supplier-side: `supplier_products`, `supplier_price_history`.
Inventory: `inventory_balances`.
Customers: `customer_profiles`, `customer_vehicles`.
Commerce: `carts`, `cart_items`, `orders`, `order_items`, `quotes`, `quote_items`.
Requests: `compatibility_requests`.

All tables have RLS enabled. Seed: 9 products + fitments/identifiers/media/supplier mappings (Keyjoint), UUIDs/slugs fixed — **must remain byte-stable**.

## 4. Existing security weaknesses (audited from `0001_initial_schema.sql`)

| # | Weakness | Location | Phase 02A action |
|---|---|---|---|
| W1 | `catalogue_read` allows **draft** products publicly (`using (true)`) | `products` | Restrict to non-draft; staff see drafts |
| W2 | `identifiers_read` exposes `supplier_sku` rows publicly | `product_identifiers` | Hide `supplier_sku` from non-staff |
| W3 | `inventory_read` exposes Pluck stock quantities publicly | `inventory_balances` | Staff (`inventory.read`) only — storefront does not query this table |
| W4 | `orders_read_auth` lets **any** authenticated user read **all** orders | `orders` | Owner-or-staff scoped |
| W5 | `order_items_read_auth` / `quotes_read_auth` cross-tenant reads | `order_items`, `quotes`, `quote_items` | Staff-scoped (quotes) / owner-or-staff (order items) |
| W6 | `requests_read_auth` exposes customer PII to any authenticated user | `compatibility_requests` | Staff (`orders.read`) only — storefront only inserts |
| W7 | `orders_insert` accepts any `status` (incl. `paid`/`confirmed`) from clients | `orders` | Insert restricted to pre-confirmation statuses |
| W8 | No staff/role/audit tables; no server-side admin authorization | — | New in `0003` |
| W9 | `suppliers`, `supplier_products`, `supplier_price_history` — first is public by design (name/note only, no cost); latter two already `using (false)` | — | Keep public supplier name; grant staff reads on supplier-side tables |

Preserved as intended: public catalogue reads for non-draft products, supplier **name** display, guest checkout insert path (pre-confirmation only), self-scoped customer profiles/carts/vehicles.

## 5. Test status (baseline, 2026-12-14)

- `npm run lint` — 0 errors / 0 warnings
- `npm run typecheck` — clean
- `npx next build` — green, 21/21 routes
- `node scripts/e2e.mjs` — 16/16 storefront checks
- `node scripts/qa-screenshots.mjs` — "No problems detected" (26 view/page combos)
- Overflow sweep 360–1920 px — clean (130 combos)
- No unit-test framework present; no database-attached tests possible in this environment (no Supabase credentials).

## 6. Files that must remain unchanged

- `supabase/migrations/0001_initial_schema.sql`, `supabase/migrations/0002_seed_catalogue.sql`, `supabase/seed.sql` (data integrity — new work goes in `0003+`)
- `src/data/seed-products.ts`, `src/data/catalogue.ts` (9 seed records, UUIDs, slugs, fitment verification values)
- `uploads/Logo.png` and derived `public/brand/*` (brand pipeline)
- Storefront route URLs and behaviour: `/`, `/shop`, `/product/[slug]`, `/cart`, `/checkout`, `/vehicles*`, `/contact`, `/categories`, `/brands`, `/about`, `/policies/*`, `/api/checkout`, `/api/requests`
- `src/lib/catalogue`, `src/lib/search`, `src/lib/pricing`, `src/hooks/use-cart` (storefront commerce logic)

## 7. Reusable dependencies and assets

- Already installed: `@supabase/supabase-js` (v2), `zod`, `clsx`, `tailwind-merge`, `lucide-react`, `playwright` (dev), Tailwind 4 tokens, `surface-card`/`skeleton`/`container-x` utilities, UI primitives (`Button`, `Input`, `Badge`, `EmptyState`, `SectionHeading`, toast hooks).
- Added in Phase 02A: `@supabase/ssr` (official cookie-based auth for App Router — required for server-side session verification; no other new runtime dependencies).
- Environment contract (`.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY` (never imported client-side), optional WhatsApp/social/Paystack keys (Paystack remains disabled).
