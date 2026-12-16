/**
 * Supplier portal context — identity + the linked supplier record.
 *
 * A SUPPLIER login is staff (same /admin/login gate), but every page in
 * /admin/supplier resolves its supplier through this helper and scopes its
 * queries by supplier id; the RLS policies from migration 0010
 * (current_supplier_id()) are the authoritative backstop.
 */

import {
  createAdminServerClient,
  requireSupplier,
  type StaffIdentity,
} from "@/lib/admin/auth";

export type SupplierRecord = {
  id: string;
  name: string;
  slug: string;
  note: string;
};

export type SupplierContext =
  | { kind: "unconfigured" }
  | { kind: "unauthenticated" }
  | { kind: "denied"; detail: string; notSupplier?: boolean }
  | { kind: "ready"; staff: StaffIdentity; supplier: SupplierRecord | null };

export async function getSupplierContext(): Promise<SupplierContext> {
  const decision = await requireSupplier();
  if (!decision.ok) {
    if (decision.reason === "unauthenticated") return { kind: "unauthenticated" };
    if (decision.reason === "unconfigured") return { kind: "unconfigured" };
    if (decision.detail === "not_supplier") {
      return {
        kind: "denied",
        detail: "This area is only available to supplier portal accounts.",
        notSupplier: true,
      };
    }
    return {
      kind: "denied",
      detail:
        decision.detail === "inactive"
          ? "This account is deactivated. Contact the administrator."
          : decision.detail === "no_staff_role"
            ? "This account has no staff role assigned, so it cannot access the supplier portal."
            : decision.detail || "Access denied.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { kind: "unconfigured" };

  // Own staff row (staff_profiles_self_read) carries the supplier link.
  const { data: me, error: meError } = await supabase
    .from("staff_profiles")
    .select("supplier_id")
    .eq("id", decision.staff.profileId)
    .maybeSingle();
  if (meError) return { kind: "denied", detail: meError.message };

  const supplierId = (me as { supplier_id: string | null } | null)?.supplier_id ?? null;
  if (!supplierId) {
    return { kind: "ready", staff: decision.staff, supplier: null };
  }

  const { data: supplier, error: supplierError } = await supabase
    .from("suppliers")
    .select("id, name, slug, note")
    .eq("id", supplierId)
    .maybeSingle();
  if (supplierError) return { kind: "denied", detail: supplierError.message };

  return {
    kind: "ready",
    staff: decision.staff,
    supplier: (supplier as SupplierRecord | null) ?? null,
  };
}
