# Pluck Automobile — Phase 01 Storefront

> **Shop Smart. Drive Further.**
> Premium Nigerian automotive spare-parts e-commerce storefront.

Customer-facing storefront for **Pluck Automobile**, an independent Nigerian spare-parts
company. Built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion and a
Supabase-ready data layer. **Keyjoint is an initial product-data reference and potential
supplier — not the owner or operator of this platform.**

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Production:

```bash
npm run build
npm run start
```

Quality gates:

```bash
npm run lint         # ESLint (next/core-web-vitals + TS)
npm run typecheck    # tsc --noEmit
npm run test:e2e     # Playwright interaction suite (needs `npm run start` running)
npm run test:visual  # Screenshots + overflow/console/broken-image checks
```

Environment: copy `.env.example` → `.env.local`. **Every variable is optional** — without
Supabase credentials the storefront runs entirely on the bundled seed catalogue and an
in-memory store for order/request submission (clearly reported in API responses).

---

## What is implemented (Phase 01)

### Brand & design system
- Supplied **horse emblem** integrated as: nav logo, compact mobile logo, footer logo,
  favicon/apple-icon (derived via `scripts/derive-brand.mjs`; source `uploads/Logo.png`
  never modified).
- Design tokens in `src/styles/globals.css` (Tailwind v4 `@theme`): deep forest green,
  metallic gold, warm off-white surfaces, charcoal/graphite contrast.
- Typography: Sora (display) + Inter (body) via `next/font`.

### Pages / routes
| Route | Notes |
|---|---|
| `/` | Hero ("Find the Right Parts. Keep Moving."), part-number search, vehicle selector, 8 category cards, featured + recent products, popular models, ordering steps, verification assist, support, newsletter |
| `/shop` | Search, category/make/brand/availability/price filters, sorting, pagination, active-filter chips, mobile filter drawer |
| `/product/[slug]` | Gallery + zoom lightbox, watermark, compatibility warning, specs, fitment status, traceability, related products, JSON-LD **only** when price is verified |
| `/cart` | Quantities, line totals, blocked-item messaging, empty state, localStorage persistence |
| `/checkout` | Nigerian form (state/city/phone), delivery + payment options, server-validated order creation, quote conversion for unverified items, **no simulated payments** |
| `/vehicles`, `/vehicles/[make]/[model]` | Make → model → year → engine selector; verified/approximate/unverified fitment labels; manual verification workflow |
| `/categories`, `/categories/[slug]`, `/brands`, `/brands/[slug]` | Browse pages |
| `/contact` | Part-verification form, general enquiry form, order assistance, FAQs |
| `/about`, `/policies/{privacy,terms,returns}` | Content pages |
| `/sitemap.xml`, `/robots.txt`, 404 | SEO |

### Catalogue & data
- **Nine seed records** from the verified public Keyjoint register — supplier names and
  part numbers preserved verbatim; **no invented prices, stock, specs or warranties**;
  incomplete records flagged `awaiting_verification`.
- `206000096AA` published with **no image** (identity unconfirmed), as required.
- JMC Vigus / JIM Remax / Hongqi HS5 use **vehicle landing visuals only**, explicitly
  labelled "not an illustration of a specific spare part".
- Product photography: supplier photo permissions were not available, so clearly
  labelled **placeholders** are used (rule-compliant). Pipeline ready:
  `npm run images:watermark` produces watermarked WebP derivatives; originals untouched.
- Watermark overlay component (`ProductImage`) — bottom-right, low opacity, never
  obscures the product.

### Search
- Product name, part number, supplier SKU, vehicle model, engine code.
- Debounced, instant suggestions, search history (localStorage), exact part-number
  matches ranked first, typo tolerance for codes, honest empty states (never fabricated).

### Commerce integrity
- Cart may hold unverified-price items, but **they can never be purchased**: the
  server-side checkout re-validates prices/availability against the catalogue and
  converts unverified lines into a **quote request** (`awaiting_availability`).
- Checkout API (`POST /api/checkout`) — Zod validation, server-side price check,
  order number `PLK-YYYYMMDD-XXXX`, persistence to Supabase when configured.
- Paystack option present but **disabled** with an honest "coming soon" state.

### Requests
- `POST /api/requests` saves compatibility/verification requests, contact messages and
  newsletter signups → Supabase `compatibility_requests`/`quotes` when configured,
  otherwise an in-memory store (response says so explicitly).

### Database
- `supabase/migrations/0001_initial_schema.sql` — all 22 entities (products,
  categories, brands, identifiers, media, fitments, suppliers, supplier_products,
  price history, inventory, profiles, vehicles, carts, items, orders, quotes,
  compatibility_requests…), UUID PKs, timestamps, slugs, publication status, provenance,
  image-permission and fitment-verification columns, RLS policies.
- `supabase/migrations/0002_seed_catalogue.sql` (+ `supabase/seed.sql`) — reference data
  and the nine seed records.

### Interaction & a11y
- Sticky scroll-aware header, mobile drawer + bottom nav, slide-out cart, filter drawer,
  animated cart count, toasts, skeletons, Framer Motion used selectively,
  `prefers-reduced-motion` honoured, skip-link, focus rings, ARIA labels/dialogs.

### Responsive
- Mobile-first; verified at **360/390/430/768/1024/1440/1920** class layouts — automated
  checks confirm **no horizontal overflow** at 390 and 1440 across all routes.

---

## Test results (2026-12-14)

- `npm run lint` — **0 errors, 0 warnings**
- `npm run typecheck` — **clean**
- `npm run build` — **✓ Compiled successfully**, 21 routes generated
- `npm run test:e2e` — **16/16 passed** (search suggestions, vehicle selector, add-to-cart,
  drawer, cart persistence, checkout reference + no-payment notice, cart clearing, URL
  filters, part-number search, honest empty state, compatibility form, empty-cart state,
  zero uncaught page errors)
- `npm run test:visual` — **no problems** (no horizontal overflow, no broken images,
  no console errors, desktop 1440 + mobile 390)

> Build note: this sandbox has ~1.3 GB free RAM. A `.gitignore` entry for `/.npm/` was
> required because Tailwind v4's source detection was scanning the npm cache and
> exhausting memory during builds.

---

## Known dependencies (not yet connected)

| Item | State |
|---|---|
| Supabase project | Schema + seed ready; add `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` to activate. Falls back to seed + in-memory store otherwise. |
| Supplier product photos | Placeholders in use until licensing/permission is granted. |
| WhatsApp support number | Not invented — set `NEXT_PUBLIC_WHATSAPP_NUMBER` to show the floating button. |
| Paystack keys | Prepared, not enabled. Orders stay `pending_confirmation`. |
| Full Keyjoint catalogue import | Architecture supports `supplier_products` import; no live API claimed. |
| Newsletter backend | Stores via `/api/requests` (in-memory until Supabase is connected). |

---

## Next steps (Phase 02)

1. Connect Supabase + run migrations/seed; switch repository layer to live queries.
2. Supplier catalogue import job → `supplier_products` review queue → canonical mapping.
3. Staff dashboard for compatibility requests, quotes and orders.
4. Enable Paystack after keys are provided (webhook-verified, idempotent order state).
5. Licensed product photography intake + `images:watermark` derivatives to Supabase Storage.
6. Customer accounts (Supabase Auth), saved vehicles, order history.
7. Real shipping-rate provider integration for checkout estimates.

---

## Project structure

```text
src/
  app/                 # routes, API routes, metadata, sitemap/robots
  components/          # layout, navigation, homepage, products, catalogue,
                       # search, vehicle-finder, cart, checkout, forms, ui
  hooks/               # cart, toast, debounce, scroll
  lib/                 # catalogue, search, pricing, validation, supabase, utils
  config/ data/ styles/ types/
supabase/migrations/   # 0001 schema, 0002 seed (+ seed.sql)
public/                # brand/, products/, vehicles/, categories/, images/
scripts/               # brand derivation, SVG assets, watermarking, QA/e2e
```
