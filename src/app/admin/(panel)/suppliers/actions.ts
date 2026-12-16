"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";

export type MappingDecisionResult = { ok: boolean; error?: string };

/**
 * Review one pending supplier SKU mapping (suppliers.write).
 *
 * "map" links the supplier SKU to a canonical Pluck product and marks the
 * mapping mapped; "reject" clears any link and marks it rejected. Runs
 * under the staff session — the supplier_products_update RLS policy
 * (migration 0008) independently enforces suppliers.write, and the WHERE
 * clause pins review_status to pending so a decision can't clobber a
 * colleague's review.
 */
export async function decideSupplierMapping(
  formData: FormData,
): Promise<MappingDecisionResult> {
  const mappingId = String(formData.get("mappingId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const productId = String(formData.get("productId") ?? "").trim();

  if (!mappingId || (intent !== "map" && intent !== "reject")) {
    return { ok: false, error: "Invalid mapping request." };
  }
  if (intent === "map" && !productId) {
    return { ok: false, error: "Choose the canonical product to link." };
  }

  const decision = await requirePermission("suppliers.write");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include suppliers.write."
          : "You are not authorised to review supplier mappings.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return { ok: false, error: "Database is not configured." };
  }

  const patch =
    intent === "map"
      ? {
          canonical_product_id: productId,
          review_status: "mapped" as const,
          updated_at: new Date().toISOString(),
        }
      : {
          canonical_product_id: null,
          review_status: "rejected" as const,
          updated_at: new Date().toISOString(),
        };

  const { data, error } = await supabase
    .from("supplier_products")
    .update(patch)
    .eq("id", mappingId)
    .eq("review_status", "pending")
    .select("id");

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "This mapping was already reviewed — refresh and try again.",
    };
  }

  revalidatePath("/admin/suppliers");
  return { ok: true };
}
