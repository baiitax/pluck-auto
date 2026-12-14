/**
 * Phase 02A — seed data integrity tests.
 *
 * Asserts that the nine Keyjoint register records remain exactly as seeded in
 * migration 0002 (slugs, part numbers, publication state, no invented prices
 * or stock, preserved fitment verification, intact supplier mappings), that
 * 0001/0002 remain non-destructively untouched by 0003, and that seed.sql
 * stays in sync with 0002.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(path.join(REPO_ROOT, rel), "utf8");

const MIG_0001 = "supabase/migrations/0001_initial_schema.sql";
const MIG_0002 = "supabase/migrations/0002_seed_catalogue.sql";
const MIG_0003 = "supabase/migrations/0003_admin_security_foundation.sql";

const EXPECTED_SLUGS = [
  "jac-s5-20t-timing-kit",
  "jac-s5-20t-piston-kit-1004011gd030",
  "chery-arrizo5-cylinder-head-e4g16-1003010",
  "chery-a5-crankshaft-484j-1005011",
  "206000096aa",
  "chery-arrizo5-15t-e4t15b-engine-repair-kit",
  "jmc-vigus",
  "jmc-jim-remax",
  "hongqi-hs5",
];

const EXPECTED_VERIFIED_PART_NUMBERS = [
  "1004011GD030",
  "E4G16-1003010",
  "484J-1005011",
];

function section(sql: string, startNeedle: string, endNeedle: string): string {
  const start = sql.indexOf(startNeedle);
  assert.ok(start >= 0, `missing section start: ${startNeedle}`);
  const end = sql.indexOf(endNeedle, start);
  assert.ok(end > start, `missing section end: ${endNeedle}`);
  return sql.slice(start, end);
}

test("seed contains exactly the nine register records — no duplicates, no extras", () => {
  const sql = read(MIG_0002);
  const productsBlock = section(sql, "insert into products (", "on conflict (slug) do nothing;");
  const valueRows = productsBlock.match(/^\s+\('seed-/gm) ?? [];
  assert.equal(valueRows.length, 9, "expected exactly 9 product rows");

  for (const slug of EXPECTED_SLUGS) {
    const occurrences = productsBlock.split(`'${slug}'`).length - 1;
    // slug appears once as the slug value (other columns use different text)
    assert.ok(occurrences >= 1, `slug ${slug} missing from seed`);
    assert.equal(
      productsBlock.split(`,'${slug}',`).length - 1,
      1,
      `slug ${slug} must appear exactly once as a slug column value`,
    );
  }
});

test("no prices, stock quantities or fabricated availability are seeded", () => {
  const sql = read(MIG_0002);
  const productsBlock = section(sql, "insert into products (", "on conflict (slug) do nothing;");
  // price_ngn must be null and price_status 'unavailable' for every record
  assert.ok(
    productsBlock.includes("'[]'::jsonb, null, 'unavailable', 'unknown'"),
    "products insert must seed null price with unavailable status",
  );
  // no numeric price literals in the product values
  assert.ok(
    !/,\s*\d{3,}(\.\d{2})?,\s*'(verified|unverified)'/.test(productsBlock),
    "no numeric selling price may be seeded",
  );
  // no inventory quantities are seeded anywhere in 0002
  assert.ok(
    !sql.includes("insert into inventory_balances"),
    "0002 must not seed inventory balances (no invented stock)",
  );
});

test("part numbers are preserved exactly as supplied", () => {
  const sql = read(MIG_0002);
  for (const pn of EXPECTED_VERIFIED_PART_NUMBERS) {
    assert.ok(sql.includes(`'${pn}'`), `part number ${pn} must remain in the seed`);
  }
  assert.ok(sql.includes("'206000096AA'"), "unclassified record number must remain");
  // Supplier names preserved verbatim
  assert.ok(sql.includes("Keyjoint"));
  assert.ok(sql.includes("'JAC S5 2.0T TIMING KIT'"));
  assert.ok(sql.includes("'HONGQI HS5'"));
});

test("fitment verification values are preserved (no upgrade to verified)", () => {
  const sql = read(MIG_0002);
  const fitmentsBlock = section(
    sql,
    "insert into product_fitments",
    "on conflict do nothing;",
  );
  const approximate = fitmentsBlock.match(/'approximate'/g)?.length ?? 0;
  const unverified = fitmentsBlock.match(/'unverified'/g)?.length ?? 0;
  assert.equal(approximate, 5, "five approximate fitments expected");
  assert.equal(unverified, 3, "three unverified vehicle-reference fitments expected");
  // standalone 'verified' must not appear as a fitment verification value
  assert.equal(
    fitmentsBlock.match(/'verified'/g)?.length ?? 0,
    0,
    "no fitment may be upgraded to verified",
  );
  // 206000096AA has no fitment row (identity unconfirmed)
  assert.ok(!fitmentsBlock.includes("206000096aa"));
});

test("image permission status stays pending/placeholder; 206000096AA has no media", () => {
  const sql = read(MIG_0002);
  const mediaBlock = section(sql, "insert into product_media", "on conflict do nothing;");
  const mediaRows = mediaBlock.match(/^\s+\('[a-z0-9-]+','(product|vehicle)'/gm) ?? [];
  assert.equal(mediaRows.length, 8, "eight media rows (nine products minus the unconfirmed one)");
  assert.ok(!mediaBlock.includes("206000096aa"), "unconfirmed record must have no image");
  // permission_status is hard-coded to 'placeholder' in the insert's select
  assert.ok(
    mediaBlock.includes("'placeholder', v.source"),
    "every media row must be seeded with placeholder permission",
  );
  assert.ok(sql.includes("image_permission_status"));
});

test("supplier mappings remain intact: 9 supplier SKUs, all pending review", () => {
  const sql = read(MIG_0002);
  const supplierBlock = section(sql, "insert into supplier_products", "on conflict (supplier_id, supplier_sku) do nothing;");
  const rows = supplierBlock.match(/^\s+\('[^']+'/gm) ?? [];
  assert.equal(rows.length, 9, "nine supplier product rows expected");
  // review_status is hard-coded to 'pending' in the insert's select — supplier
  // availability is an observation awaiting review, never assumed mapped.
  assert.ok(
    supplierBlock.includes(", 'pending'"),
    "supplier rows keep pending review status",
  );
  // products reference the supplier as source
  const productsBlock = section(sql, "insert into products (", "on conflict (slug) do nothing;");
  assert.ok(productsBlock.includes("(select id from sup)"));
});

test("migration 0003 is additive — it never drops, truncates or rewrites catalogue data", () => {
  const sql = read(MIG_0003);
  const forbidden = [
    /drop table/i,
    /truncate\s/i,
    /delete from\s+(products|product_|supplier|orders|quotes|carts)/i,
    /update\s+(products|product_|suppliers)\s+set/i,
    /drop column/i,
  ];
  for (const re of forbidden) {
    assert.ok(!re.test(sql), `0003 must not contain destructive statement: ${re}`);
  }
  // …and it must create the admin foundation tables
  for (const table of [
    "staff_profiles",
    "staff_roles",
    "staff_role_assignments",
    "role_permissions",
    "audit_logs",
  ]) {
    assert.ok(sql.includes(`create table if not exists ${table}`), `missing table ${table}`);
  }
  assert.ok(sql.includes("enable row level security"), "RLS must be enabled on new tables");
});

test("supabase/seed.sql remains identical to migration 0002", () => {
  const seed = read("supabase/seed.sql");
  const mig0002 = read(MIG_0002);
  assert.equal(seed.trim(), mig0002.trim(), "seed.sql must mirror 0002 exactly");
});

test("migrations 0001 and 0002 still exist untouched by the admin work", () => {
  const sql1 = read(MIG_0001);
  const sql2 = read(MIG_0002);
  // Sanity markers from the original Phase 01 migrations
  assert.ok(sql1.includes("create table if not exists products"));
  assert.ok(sql1.includes('create policy "catalogue_read"') || sql1.includes("catalogue_read"));
  assert.ok(sql2.includes("Keyjoint public product register (Phase 01 seed)"));
  assert.ok(sql2.includes("on conflict (slug) do nothing"));
});
