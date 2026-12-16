/**
 * Phase 02A — dashboard metric computation tests.
 * Covers: correct KPI calculations from real rows, explicit "not configured"
 * markers for unbuilt modules (never a fabricated zero), and separation of
 * supplier-backed sourcing from Pluck-owned stock inputs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  computeDashboardMetrics,
  type FitmentRow,
  type IdentifierRow,
  type InventoryRow,
  type ModuleStates,
  type ProductRow,
  type StaffRow,
  type SupplierProductRow,
  type SupplierRow,
} from "../src/lib/admin/metrics";

const NOT_CONFIGURED_MODULES: ModuleStates = {
  b2bOrders: "not_configured",
  buyerApplications: "not_configured",
  inventoryAlerts: "not_configured",
};

function product(overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    publication_status: "awaiting_verification",
    price_status: "unavailable",
    price_ngn: null,
    image_permission_status: "placeholder",
    source_supplier_id: "supplier-1",
    ...overrides,
  };
}

const fixture = {
  products: [
    product(), // awaiting, no price, placeholder image
    product({ publication_status: "published", price_status: "verified", price_ngn: 150000, image_permission_status: "licensed" }),
    product({ publication_status: "draft" }),
    product({ publication_status: "published", price_status: "unverified", price_ngn: 90000, image_permission_status: "cleared" }),
    product({ source_supplier_id: null }),
  ],
  identifiers: [
    { verified: true, type: "part_number" },
    { verified: false, type: "supplier_sku" },
    { verified: false, type: "supplier_sku" },
    { verified: false, type: "part_number" },
  ] as IdentifierRow[],
  fitments: [
    { verification: "verified" },
    { verification: "approximate" },
    { verification: "approximate" },
    { verification: "unverified" },
  ] as FitmentRow[],
  supplierProducts: [
    { supplier_id: "supplier-1", canonical_product_id: "p1", review_status: "mapped" },
    { supplier_id: "supplier-1", canonical_product_id: null, review_status: "pending" },
    { supplier_id: "supplier-1", canonical_product_id: null, review_status: "pending" },
    { supplier_id: "supplier-2", canonical_product_id: null, review_status: "rejected" },
  ] as SupplierProductRow[],
  suppliers: [
    { id: "supplier-1", name: "Keyjoint" },
    { id: "supplier-2", name: "Other Co" },
  ] as SupplierRow[],
  staff: [
    { is_active: true },
    { is_active: true },
    { is_active: false },
  ] as StaffRow[],
  inventory: [
    { status: "in_stock", quantity: 4 },
    { status: "unknown", quantity: null },
  ] as InventoryRow[],
  modules: NOT_CONFIGURED_MODULES,
};

test("product KPIs are counted from the actual rows", () => {
  const m = computeDashboardMetrics(fixture);
  assert.equal(m.products.total, 5);
  assert.equal(m.products.published, 2);
  assert.equal(m.products.awaitingVerification, 2);
  assert.equal(m.products.draft, 1);
  // rows without a verified price count as missing selling price
  assert.equal(m.products.missingSellingPrice, 4);
  // licensed + cleared are approved; placeholder/pending are not
  assert.equal(m.products.missingApprovedImage, 3);
  assert.equal(m.products.withoutSupplierMapping, 1);
});

test("identifier and fitment intelligence reflects verification state", () => {
  const m = computeDashboardMetrics(fixture);
  assert.equal(m.identifiers.total, 4);
  assert.equal(m.identifiers.unverified, 3);
  assert.equal(m.identifiers.unverifiedSupplierSku, 2);
  assert.equal(m.fitments.verified, 1);
  assert.equal(m.fitments.approximate, 2);
  assert.equal(m.fitments.unverified, 1);
});

test("supplier mapping queue and active suppliers are derived, not invented", () => {
  const m = computeDashboardMetrics(fixture);
  assert.equal(m.supplierMappings.mapped, 1);
  assert.equal(m.supplierMappings.pending, 2);
  assert.equal(m.supplierMappings.rejected, 1);
  // supplier-1 is referenced by products AND has a mapped row; supplier-2 only
  // has a rejected row → not active.
  assert.equal(m.suppliers.total, 2);
  assert.equal(m.suppliers.active, 1);
});

test("staff counts come from real staff rows", () => {
  const m = computeDashboardMetrics(fixture);
  assert.equal(m.staff.total, 3);
  assert.equal(m.staff.active, 2);
  assert.equal(m.kpis.registeredStaff, 3);
});

test("unimplemented modules are marked 'not_configured', never as zero", () => {
  const m = computeDashboardMetrics(fixture);
  assert.equal(m.kpis.b2bOrders, "not_configured");
  assert.equal(m.kpis.buyerApplications, "not_configured");
  assert.equal(m.kpis.inventoryAlerts, "not_configured");
  // explicit type guard: marker is a string, distinct from the number 0
  assert.notEqual(m.kpis.b2bOrders, 0 as unknown as string);
  assert.equal(typeof m.kpis.b2bOrders, "string");
});

test("restricted module values pass through as their own marker", () => {
  const m = computeDashboardMetrics({
    ...fixture,
    modules: { b2bOrders: "restricted", buyerApplications: 5, inventoryAlerts: "restricted" },
  });
  assert.equal(m.kpis.b2bOrders, "restricted");
  assert.equal(m.kpis.buyerApplications, 5);
  assert.equal(m.kpis.inventoryAlerts, "restricted");
  // distinct from both a count and the not-configured marker
  assert.notEqual(m.kpis.b2bOrders, 0 as unknown as string);
  assert.notEqual(m.kpis.b2bOrders, "not_configured");
});

test("configured module values pass through as real numbers (including 0)", () => {
  const m = computeDashboardMetrics({
    ...fixture,
    modules: { b2bOrders: 0, buyerApplications: 3, inventoryAlerts: 1 },
  });
  assert.equal(m.kpis.b2bOrders, 0);
  assert.equal(m.kpis.buyerApplications, 3);
  assert.equal(m.kpis.inventoryAlerts, 1);
});

test("inventory rows never leak into product or supplier KPIs", () => {
  // Inventory is Pluck-owned stock; it must not change supplier-backed metrics.
  const withStock = computeDashboardMetrics({
    ...fixture,
    inventory: [
      { status: "in_stock", quantity: 9999 },
      { status: "low_stock", quantity: 1 },
    ],
  });
  const withoutStock = computeDashboardMetrics({ ...fixture, inventory: [] });
  assert.deepEqual(withStock.kpis, withoutStock.kpis);
  assert.deepEqual(withStock.suppliers, withoutStock.suppliers);
});

test("empty database yields honest zeros for existing modules", () => {
  const m = computeDashboardMetrics({
    products: [],
    identifiers: [],
    fitments: [],
    supplierProducts: [],
    suppliers: [],
    staff: [],
    inventory: [],
    modules: NOT_CONFIGURED_MODULES,
  });
  assert.equal(m.kpis.catalogueProducts, 0);
  assert.equal(m.kpis.registeredStaff, 0);
  assert.equal(m.kpis.activeSuppliers, 0);
  // …while unbuilt modules keep their marker even on an empty database.
  assert.equal(m.kpis.b2bOrders, "not_configured");
});

test("staff KPI is null (not 0) when the caller lacks staff.read", () => {
  const m = computeDashboardMetrics({ ...fixture, staff: null });
  assert.equal(m.staff.total, null);
  assert.equal(m.staff.active, null);
  assert.equal(m.kpis.registeredStaff, null);
});
