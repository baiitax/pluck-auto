# Phase 02A — Seed Data Integrity Report

Scope: prove the nine Keyjoint register records and all Phase 01 catalogue
data survived Phase 02A unchanged, and that migration `0003` is strictly
additive.

## 1. Files protected (untouched by this branch)

| File | Status |
|---|---|
| `supabase/migrations/0001_initial_schema.sql` | unchanged (modified only via new `drop policy if exists`/`create policy` statements inside **0003**, never by editing 0001) |
| `supabase/migrations/0002_seed_catalogue.sql` | unchanged — byte-identical to `main` |
| `supabase/seed.sql` | unchanged — byte-identical to 0002 (test-enforced) |
| `src/data/seed-products.ts`, `src/data/catalogue.ts` | unchanged |
| Storefront routes, cart/checkout logic, APIs | unchanged (behaviour verified by e2e) |

New migration: `supabase/migrations/0003_admin_security_foundation.sql`
(create-only; unit test forbids `DROP TABLE`, `TRUNCATE`, `DELETE FROM
products…`, `UPDATE products SET…`).

## 2. The nine records (verified by `tests/seed-integrity.test.ts`)

| # | Slug (immutable) | Part number / SKU | Publication | Price | Media | Fitment |
|---|---|---|---|---|---|---|
| 1 | `jac-s5-20t-timing-kit` | supplier SKU `JAC S5 2.0T TIMING KIT` | awaiting_verification | **null / unavailable** | placeholder | approximate |
| 2 | `jac-s5-20t-piston-kit-1004011gd030` | `1004011GD030` (verified) | awaiting_verification | null / unavailable | placeholder | approximate |
| 3 | `chery-arrizo5-cylinder-head-e4g16-1003010` | `E4G16-1003010` (verified) | awaiting_verification | null / unavailable | placeholder | approximate |
| 4 | `chery-a5-crankshaft-484j-1005011` | `484J-1005011` (verified) | awaiting_verification | null / unavailable | placeholder | approximate |
| 5 | `206000096aa` | `206000096AA` (unverified) | awaiting_verification | null / unavailable | **none (by design)** | **none (identity unconfirmed)** |
| 6 | `chery-arrizo5-15t-e4t15b-engine-repair-kit` | supplier SKU | awaiting_verification | null / unavailable | placeholder | approximate |
| 7 | `jmc-vigus` | supplier SKU `JMC VIGUS` | awaiting_verification | null / unavailable | vehicle visual (labelled) | unverified |
| 8 | `jmc-jim-remax` | supplier SKU `JMC JIM REMAX` | awaiting_verification | null / unavailable | vehicle visual (labelled) | unverified |
| 9 | `hongqi-hs5` | supplier SKU `HONGQI HS5` | awaiting_verification | null / unavailable | vehicle visual (labelled) | unverified |

Machine-checked invariants (all passing, 28/28 unit tests):

- exactly **9** product rows, each slug present exactly once (no duplicates,
  no extras, `on conflict (slug) do nothing` retained);
- `price_ngn` seeded `null`, `price_status = 'unavailable'`,
  `availability = 'unknown'` for every record — **no invented prices**;
- `0002` contains **no** `insert into inventory_balances` — **no invented
  stock**;
- fitments: 5 × `approximate` + 3 × `unverified`, **0 × `verified`** — no
  fitment upgraded; `206000096aa` has no fitment row;
- identifiers: 3 verified part numbers preserved verbatim, `206000096AA`
  remains unverified;
- media: 8 rows, all `permission_status = 'placeholder'` (hard-coded in the
  insert), `206000096aa` excluded;
- supplier mappings: 9 `supplier_products` rows for Keyjoint, all
  `review_status = 'pending'`; products keep `source_supplier_id` linkage;
- supplier names/part numbers preserved verbatim
  (`JAC S5 2.0T TIMING KIT`, `HONGQI HS5`, …);
- `supabase/seed.sql` byte-identical to migration 0002.

## 3. Migration 0003 data-safety review

Test-enforced forbidden statements: `DROP TABLE`, `TRUNCATE`,
`DELETE FROM products|product_*|supplier*|orders|quotes|carts`,
`UPDATE products|product_*|suppliers SET`, `DROP COLUMN` — none present.

Policy statements that *touch* existing tables are limited to
`DROP POLICY IF EXISTS` + `CREATE POLICY` (0003 §6) — row data is never
modified, and every dropped public-read policy is replaced with a narrower
equivalent that preserves documented storefront behaviour (see
`03-security-and-authorization.md` §3).

## 4. Dashboard metrics vs. seed

When a database is connected, dashboard numbers are computed from **live
rows only** (`computeDashboardMetrics`). The bundled TypeScript seed is never
consulted by `/admin` — in this environment (no credentials) the dashboard
instead shows the explicit "Database not connected" warning with every KPI
marked "Not configured" (browser evidence
`evidence/03-dashboard-db-not-configured.png`).

## 5. Result

**Seed integrity: PASS** — 9/9 records intact, no duplicates, no invented
prices/stock/fitments, supplier mappings preserved, migrations additive.
