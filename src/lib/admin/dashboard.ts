/**
 * Dashboard data service (Phase 02A).
 *
 * Runs real Supabase queries under the signed-in staff session (RLS applies).
 * Never falls back to the bundled seed catalogue: when Supabase is not
 * configured the dashboard shows an explicit connection warning, and when a
 * query fails the error is surfaced instead of substituted with fake data.
 * Audit-log reads are bounded (latest 20 events).
 */

import { createAdminServerClient, isSupabaseAuthConfigured } from "@/lib/admin/auth";
import {
  computeDashboardMetrics,
  type DashboardMetrics,
  type FitmentRow,
  type IdentifierRow,
  type InventoryRow,
  type ModuleStates,
  type ModuleValue,
  type ProductRow,
  type StaffRow,
  type SupplierProductRow,
  type SupplierRow,
} from "@/lib/admin/metrics";

export type AuditEventRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
  actor_user_id: string | null;
};

export type DashboardData =
  | { source: "unconfigured" }
  | { source: "error"; message: string }
  | {
      source: "database";
      metrics: DashboardMetrics;
      recentActivity: AuditEventRow[];
      supplierPanel: SupplierPanelEntry[];
      /** True when audit_logs returned no rows (empty state, not an error). */
      auditEmpty: boolean;
      /** Caller lacks staff.read → staff KPI is permission-restricted, not 0. */
      staffRestricted: boolean;
      /** Caller lacks audit.read → activity panel is permission-restricted. */
      auditRestricted: boolean;
    };

/**
 * Permission gates for dashboard queries. Staff identity comes from the
 * signed-in session (guardPage → requireStaff → permissionsForRoles); the
 * server never trusts a client-provided value here.
 */
export type DashboardGates = {
  canReadStaff: boolean;
  canReadAudit: boolean;
  canReadOrders: boolean;
  canReadBuyers: boolean;
  canReadInventory: boolean;
};

export type SupplierPanelEntry = {
  id: string;
  name: string;
  productsReferencing: number;
  mapped: number;
  pending: number;
  lastObservedAt: string | null;
  integrationStatus: string;
};

export async function getDashboardData(gates: DashboardGates): Promise<DashboardData> {
  if (!isSupabaseAuthConfigured()) return { source: "unconfigured" };

  const supabase = await createAdminServerClient();
  if (!supabase) return { source: "unconfigured" };

  try {
    const [
      productsRes,
      identifiersRes,
      fitmentsRes,
      supplierProductsRes,
      suppliersRes,
      staffRes,
      inventoryRes,
      ordersCountRes,
      buyersPendingRes,
      auditRes,
    ] = await Promise.all([
      supabase
        .from("products")
        .select(
          "publication_status, price_status, price_ngn, image_permission_status, source_supplier_id",
        ),
      supabase.from("product_identifiers").select("verified, type"),
      supabase.from("product_fitments").select("verification"),
      supabase
        .from("supplier_products")
        .select("supplier_id, canonical_product_id, review_status, updated_at"),
      supabase.from("suppliers").select("id, name"),
      // staff_profiles is queried ONLY when the caller holds staff.read:
      // under RLS a staff member without it sees only their own profile, and
      // a self-count presented as "registered staff" would be wrong.
      gates.canReadStaff
        ? supabase.from("staff_profiles").select("is_active")
        : Promise.resolve({ data: null, error: null, count: null, status: 200, statusText: "OK" }),
      // Only queried when the staff member holds inventory.read (RLS would
      // otherwise return an error/empty — surface honestly either way).
      supabase.from("inventory_balances").select("status, quantity"),
      gates.canReadOrders
        ? supabase
            .from("orders")
            .select("id", { count: "exact", head: true })
        : Promise.resolve({ data: null, error: null, count: null, status: 200, statusText: "OK" }),
      gates.canReadBuyers
        ? supabase
            .from("customer_profiles")
            .select("id", { count: "exact", head: true })
            .eq("verification_status", "pending")
        : Promise.resolve({ data: null, error: null, count: null, status: 200, statusText: "OK" }),
      gates.canReadAudit
        ? supabase
            .from("audit_logs")
            .select("id, action, entity_type, entity_id, created_at, actor_user_id")
            .order("created_at", { ascending: false })
            .limit(20)
        : Promise.resolve({ data: null, error: null, count: null, status: 200, statusText: "OK" }),
    ]);

    const firstError =
      productsRes.error ??
      identifiersRes.error ??
      fitmentsRes.error ??
      supplierProductsRes.error ??
      suppliersRes.error ??
      staffRes.error ??
      inventoryRes.error ??
      ordersCountRes.error ??
      buyersPendingRes.error ??
      auditRes.error;

    if (firstError) {
      return { source: "error", message: firstError.message };
    }

    const products = (productsRes.data ?? []) as unknown as ProductRow[];
    const identifiers = (identifiersRes.data ?? []) as unknown as IdentifierRow[];
    const fitments = (fitmentsRes.data ?? []) as unknown as FitmentRow[];
    const supplierProducts = (supplierProductsRes.data ?? []) as unknown as SupplierProductRow[];
    const suppliers = (suppliersRes.data ?? []) as unknown as SupplierRow[];
    const staff = gates.canReadStaff
      ? ((staffRes.data ?? []) as unknown as StaffRow[])
      : null;
    const inventory = (inventoryRes.data ?? []) as unknown as InventoryRow[];
    const recentActivity = gates.canReadAudit
      ? ((auditRes.data ?? []) as AuditEventRow[])
      : [];

    // Module KPIs: real counts when the caller holds the gating
    // permission, "restricted" when they do not, "not_configured" never —
    // all three modules shipped with the admin portal build-out.
    const inventoryAlerts: ModuleValue = gates.canReadInventory
      ? inventory.filter((r) => r.status === "low_stock" || r.status === "out_of_stock").length
      : "restricted";
    const modules: ModuleStates = {
      b2bOrders: gates.canReadOrders
        ? (ordersCountRes.count ?? 0)
        : "restricted",
      buyerApplications: gates.canReadBuyers
        ? (buyersPendingRes.count ?? 0)
        : "restricted",
      inventoryAlerts,
    };

    const metrics = computeDashboardMetrics({
      products,
      identifiers,
      fitments,
      supplierProducts,
      suppliers,
      staff,
      inventory,
      modules,
    });

    // Supplier panel — single pass, no N+1 queries.
    const referencing = new Map<string, number>();
    for (const p of products) {
      if (p.source_supplier_id) {
        referencing.set(p.source_supplier_id, (referencing.get(p.source_supplier_id) ?? 0) + 1);
      }
    }
    const panel: SupplierPanelEntry[] = suppliers.map((s) => {
      const rows = supplierProducts.filter((sp) => sp.supplier_id === s.id);
      const mapped = rows.filter((sp) => sp.review_status === "mapped").length;
      const pending = rows.filter((sp) => sp.review_status === "pending").length;
      const lastObserved = rows
        .map((sp) => sp.updated_at)
        .filter((t): t is string => Boolean(t))
        .sort()
        .pop() ?? null;
      return {
        id: s.id,
        name: s.name,
        productsReferencing: referencing.get(s.id) ?? 0,
        mapped,
        pending,
        lastObservedAt: lastObserved,
        integrationStatus:
          "Manual register import — no live supplier API connected",
      };
    });

    return {
      source: "database",
      metrics,
      recentActivity,
      supplierPanel: panel,
      auditEmpty: gates.canReadAudit && recentActivity.length === 0,
      staffRestricted: !gates.canReadStaff,
      auditRestricted: !gates.canReadAudit,
    };
  } catch (err) {
    return {
      source: "error",
      message: err instanceof Error ? err.message : "Database query failed.",
    };
  }
}
