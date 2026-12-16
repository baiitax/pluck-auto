"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";

export type PricingResult = { ok: boolean; error?: string };

const PRICE_STATUSES = ["verified", "unverified", "unavailable"] as const;

/**
 * Set or clear a product's selling price (pricing.approve).
 *
 * The products_price_update RLS policy (migration 0009) gates the write,
 * and the products_price_guard trigger refuses any column outside
 * {price_ngn, price_status, updated_at} — this editor can never become a
 * general catalogue editor. An empty price clears price_ngn and forces
 * price_status to unavailable so the storefront stays catalogue-honest.
 */
export async function updateSellingPrice(formData: FormData): Promise<PricingResult> {
  const productId = String(formData.get("productId") ?? "");
  const priceRaw = String(formData.get("price") ?? "").trim();
  let priceStatus = String(formData.get("priceStatus") ?? "");

  if (!productId || !(PRICE_STATUSES as readonly string[]).includes(priceStatus)) {
    return { ok: false, error: "Invalid price request." };
  }

  let priceNgN: number | null = null;
  if (priceRaw !== "") {
    const n = Number(priceRaw);
    if (!Number.isFinite(n) || n < 0) {
      return { ok: false, error: "Enter a valid NGN amount (0 or more)." };
    }
    priceNgN = Math.round(n * 100) / 100;
  } else {
    // No amount → the price cannot be "verified".
    priceStatus = "unavailable";
  }

  const decision = await requirePermission("pricing.approve");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include pricing.approve."
          : "You are not authorised to change prices.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { data, error } = await supabase
    .from("products")
    .update({
      price_ngn: priceNgN,
      price_status: priceStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Product not found — refresh and try again." };
  }

  revalidatePath("/admin/pricing");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  return { ok: true };
}

/**
 * Append one supplier cost observation (suppliers.write) to the internal
 * ledger. Append-only: the table has no client update or delete path.
 */
export async function recordCostObservation(formData: FormData): Promise<PricingResult> {
  const supplierProductId = String(formData.get("supplierProductId") ?? "");
  const priceRaw = String(formData.get("price") ?? "").trim();

  if (!supplierProductId || priceRaw === "") {
    return { ok: false, error: "Choose a supplier SKU and enter the observed cost." };
  }
  const n = Number(priceRaw);
  if (!Number.isFinite(n) || n <= 0) {
    return { ok: false, error: "Enter a valid NGN cost above zero." };
  }

  const decision = await requirePermission("suppliers.write");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include suppliers.write."
          : "You are not authorised to record supplier costs.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { error } = await supabase.from("supplier_price_history").insert({
    supplier_product_id: supplierProductId,
    price_ngn: Math.round(n * 100) / 100,
    currency: "NGN",
    observed_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/pricing");
  return { ok: true };
}
