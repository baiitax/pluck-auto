"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";
import { isOrderStatus, ORDER_TRANSITIONS } from "@/lib/admin/orders";

export type OrderStatusResult = { ok: boolean; error?: string; status?: string };

/**
 * Advance one order's status (admin portal, orders.write).
 *
 * Runs under the signed-in staff session — no service-role key. Two
 * database layers back it independently: the orders_update RLS policy
 * (orders.write) and the order_status_guard trigger from migration 0008,
 * which refuses any transition outside the approved workflow. The WHERE
 * clause pins the expected current status so two staff editing the same
 * order cannot silently overwrite each other.
 */
export async function updateOrderStatus(formData: FormData): Promise<OrderStatusResult> {
  const orderId = String(formData.get("orderId") ?? "");
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");

  if (!orderId || !isOrderStatus(from) || !isOrderStatus(to)) {
    return { ok: false, error: "Invalid status request." };
  }
  if (!ORDER_TRANSITIONS[from].includes(to)) {
    return { ok: false, error: `Moving an order from ${from} to ${to} is not allowed.` };
  }

  const decision = await requirePermission("orders.write");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include orders.write."
          : "You are not authorised to update orders.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return { ok: false, error: "Database is not configured." };
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ status: to, updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", from)
    .select("id, status");

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "The order changed while you were editing — refresh and try again.",
    };
  }

  revalidatePath("/admin/orders");
  return { ok: true, status: to };
}
