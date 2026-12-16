/**
 * Pure dashboard metric computation (Phase 02A).
 *
 * Self-contained (no imports) so the unit suite can compile and test it in
 * isolation. Every number here is derived from real database rows fetched by
 * src/lib/admin/dashboard.ts — this module never invents values, and modules
 * that are not implemented yet are reported as "not_configured" instead of a
 * fabricated zero.
 */

export type ModuleState = "configured" | "not_configured";

export type ProductRow = {
  publication_status: string;
  price_status: string;
  price_ngn: number | null;
  image_permission_status: string;
  source_supplier_id: string | null;
};

export type IdentifierRow = {
  verified: boolean;
  type: string;
};

export type FitmentRow = {
  verification: string;
};

export type SupplierProductRow = {
  supplier_id: string;
  canonical_product_id: string | null;
  review_status: string;
  updated_at?: string;
};

export type SupplierRow = {
  id: string;
  name: string;
};

export type StaffRow = {
  is_active: boolean;
};

export type InventoryRow = {
  status: string;
  quantity: number | null;
};

/**
 * Per-module KPI value: an actual record count, the explicit marker that
 * the module does not exist yet, or "restricted" when the signed-in staff
 * member lacks the permission that gates the underlying query. Neither
 * marker is ever rendered as 0.
 */
export type ModuleValue = number | "not_configured" | "restricted";

/** Module KPI states — configured counts vs honest markers. */
export type ModuleStates = {
  b2bOrders: ModuleValue;
  buyerApplications: ModuleValue;
  inventoryAlerts: ModuleValue;
};

export type DashboardMetrics = {
  products: {
    total: number;
    published: number;
    awaitingVerification: number;
    draft: number;
    missingSellingPrice: number;
    missingApprovedImage: number;
    withoutSupplierMapping: number;
  };
  identifiers: {
    total: number;
    unverified: number;
    unverifiedSupplierSku: number;
  };
  fitments: {
    total: number;
    unverified: number;
    approximate: number;
    verified: number;
  };
  supplierMappings: {
    mapped: number;
    pending: number;
    rejected: number;
  };
  /** null = caller lacks staff.read — permission-restricted, never a fabricated 0. */
  staff: {
    total: number | null;
    active: number | null;
  };
  suppliers: {
    total: number;
    active: number;
  };
  /** KPI card values — numbers or an explicit "not configured" marker. */
  kpis: {
    catalogueProducts: number;
    publishedProducts: number;
    awaitingVerification: number;
    /** null = caller lacks staff.read (RLS would under-count to self only). */
    registeredStaff: number | null;
    activeSuppliers: number;
    b2bOrders: ModuleValue;
    buyerApplications: ModuleValue;
    inventoryAlerts: ModuleValue;
  };
  modules: ModuleStates;
};

export const NOT_CONFIGURED = "not_configured" as const;

export function computeDashboardMetrics(input: {
  products: ProductRow[];
  identifiers: IdentifierRow[];
  fitments: FitmentRow[];
  supplierProducts: SupplierProductRow[];
  suppliers: SupplierRow[];
  /** null when the caller lacks staff.read — KPI becomes null, not 0. */
  staff: StaffRow[] | null;
  inventory: InventoryRow[];
  modules: ModuleStates;
}): DashboardMetrics {
  const { products, identifiers, fitments, supplierProducts, suppliers, staff, modules } =
    input;

  const published = products.filter((p) => p.publication_status === "published").length;
  const awaiting = products.filter(
    (p) => p.publication_status === "awaiting_verification",
  ).length;
  const draft = products.filter((p) => p.publication_status === "draft").length;

  const missingSellingPrice = products.filter(
    (p) => p.price_ngn == null || p.price_status !== "verified",
  ).length;

  const missingApprovedImage = products.filter(
    (p) => p.image_permission_status !== "cleared" && p.image_permission_status !== "licensed",
  ).length;

  const withoutSupplierMapping = products.filter(
    (p) => p.source_supplier_id == null,
  ).length;

  const unverifiedIdentifiers = identifiers.filter((i) => !i.verified).length;
  const unverifiedSupplierSkus = identifiers.filter(
    (i) => !i.verified && i.type === "supplier_sku",
  ).length;

  const fitmentVerified = fitments.filter((f) => f.verification === "verified").length;
  const fitmentApproximate = fitments.filter((f) => f.verification === "approximate").length;
  const fitmentUnverified = fitments.filter((f) => f.verification === "unverified").length;

  const mapped = supplierProducts.filter((s) => s.review_status === "mapped").length;
  const pendingMappings = supplierProducts.filter((s) => s.review_status === "pending").length;
  const rejectedMappings = supplierProducts.filter((s) => s.review_status === "rejected").length;

  // A supplier is "active" when at least one canonical product references it
  // (products.source_supplier_id) or a supplier record has been mapped to a
  // canonical product (supplier_products.canonical_product_id).
  const activeSupplierIds = new Set<string>();
  for (const p of products) {
    if (p.source_supplier_id) activeSupplierIds.add(p.source_supplier_id);
  }
  for (const s of supplierProducts) {
    if (s.canonical_product_id) activeSupplierIds.add(s.supplier_id);
  }

  const staffActive = staff ? staff.filter((s) => s.is_active).length : null;

  return {
    products: {
      total: products.length,
      published,
      awaitingVerification: awaiting,
      draft,
      missingSellingPrice,
      missingApprovedImage,
      withoutSupplierMapping,
    },
    identifiers: {
      total: identifiers.length,
      unverified: unverifiedIdentifiers,
      unverifiedSupplierSku: unverifiedSupplierSkus,
    },
    fitments: {
      total: fitments.length,
      unverified: fitmentUnverified,
      approximate: fitmentApproximate,
      verified: fitmentVerified,
    },
    supplierMappings: {
      mapped,
      pending: pendingMappings,
      rejected: rejectedMappings,
    },
    staff: {
      total: staff ? staff.length : null,
      active: staffActive,
    },
    suppliers: {
      total: suppliers.length,
      active: activeSupplierIds.size,
    },
    kpis: {
      catalogueProducts: products.length,
      publishedProducts: published,
      awaitingVerification: awaiting,
      registeredStaff: staff ? staff.length : null,
      activeSuppliers: activeSupplierIds.size,
      // Modules that do not exist yet keep their explicit marker — never a
      // fabricated zero. When a module ships, pass its real count instead.
      b2bOrders: modules.b2bOrders,
      buyerApplications: modules.buyerApplications,
      inventoryAlerts: modules.inventoryAlerts,
    },
    modules,
  };
}
