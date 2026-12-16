"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";

export type InventoryResult = { ok: boolean; error?: string };

const STATUSES = [
  "in_stock",
  "low_stock",
  "on_request",
  "out_of_stock",
  "unknown",
] as const;

function parseQuantity(raw: string): { ok: true; value: number | null } | { ok: false } {
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: null };
  const n = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(n) || n < 0 || String(n) !== trimmed.replace(/^\+/, "")) {
    return { ok: false };
  }
  return { ok: true, value: n };
}

/**
 * Adjust one inventory balance (inventory.write). Pluck-owned stock only —
 * supplier-backed availability lives with suppliers and is never merged in.
 * The inventory_update RLS policy (migration 0009) enforces the same
 * permission in the database.
 */
export async function adjustInventory(formData: FormData): Promise<InventoryResult> {
  const balanceId = String(formData.get("balanceId") ?? "");
  const status = String(formData.get("status") ?? "");
  const quantity = parseQuantity(String(formData.get("quantity") ?? ""));

  if (!balanceId || !(STATUSES as readonly string[]).includes(status) || !quantity.ok) {
    return { ok: false, error: "Invalid adjustment request." };
  }

  const decision = await requirePermission("inventory.write");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include inventory.write."
          : "You are not authorised to adjust inventory.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("inventory_balances")
    .update({
      quantity: quantity.value,
      status,
      observed_at: now,
      updated_at: now,
    })
    .eq("id", balanceId)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Balance not found — refresh and try again." };
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Record a balance for a product that has none yet (inventory.write).
 * The application refuses duplicates — the schema has no unique constraint
 * on product_id, so the check happens here before the insert.
 */
export async function recordInventory(formData: FormData): Promise<InventoryResult> {
  const productId = String(formData.get("productId") ?? "");
  const status = String(formData.get("status") ?? "");
  const quantity = parseQuantity(String(formData.get("quantity") ?? ""));

  if (!productId || !(STATUSES as readonly string[]).includes(status) || !quantity.ok) {
    return { ok: false, error: "Invalid balance request." };
  }

  const decision = await requirePermission("inventory.write");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include inventory.write."
          : "You are not authorised to record inventory.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const existing = await supabase
    .from("inventory_balances")
    .select("id")
    .eq("product_id", productId)
    .limit(1);
  if (existing.error) return { ok: false, error: existing.error.message };
  if ((existing.data ?? []).length > 0) {
    return { ok: false, error: "That product already has a balance record." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("inventory_balances").insert({
    product_id: productId,
    quantity: quantity.value,
    status,
    observed_at: now,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  return { ok: true };
}
