"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export type PriceResult = { ok: boolean; error?: string };

/**
 * Append one cost observation for a product on THIS supplier's account.
 * RLS (supplier_price_history_supplier_insert, migration 0010) rejects any
 * supplier_product_id outside the caller's supplier — the explicit ownership
 * check below just turns that into a friendly message.
 */
export async function submitSupplierPrice(formData: FormData): Promise<PriceResult> {
  const ctx = await getSupplierContext();
  if (ctx.kind !== "ready") {
    return { ok: false, error: "Your session expired — sign in again." };
  }
  if (!ctx.supplier) {
    return { ok: false, error: "No supplier record is linked to this login." };
  }

  const productId = String(formData.get("supplier_product_id") ?? "");
  const priceRaw = String(formData.get("price_ngn") ?? "").trim();
  const price = Number(priceRaw);

  if (!productId) return { ok: false, error: "Choose a product." };
  if (!priceRaw || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: "Enter a price above zero (NGN)." };
  }
  if (price > 999_999_999.99) {
    return { ok: false, error: "That price is out of range." };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { data: product, error: productError } = await supabase
    .from("supplier_products")
    .select("id")
    .eq("id", productId)
    .eq("supplier_id", ctx.supplier.id)
    .maybeSingle();
  if (productError) return { ok: false, error: productError.message };
  if (!product) {
    return { ok: false, error: "That product is not on your supplier account." };
  }

  const { error } = await supabase.from("supplier_price_history").insert({
    supplier_product_id: productId,
    price_ngn: price,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/supplier");
  revalidatePath("/admin/supplier/prices");
  return { ok: true };
}
