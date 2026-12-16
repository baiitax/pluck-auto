/**
 * Order status workflow — shared by the admin Orders page, its server
 * actions, and the dashboard. The transition table mirrors the database
 * guard trigger in migration 0008 (enforce_order_status_transition): the UI
 * only offers legal moves, and the database refuses illegal ones even if a
 * client bypasses this list.
 */

export const ORDER_STATUSES = [
  "pending_confirmation",
  "awaiting_availability",
  "confirmed",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: "Pending confirmation",
  awaiting_availability: "Awaiting availability",
  confirmed: "Confirmed",
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Allowed forward transitions (delivered & cancelled are terminal). */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_confirmation: ["awaiting_availability", "confirmed", "cancelled"],
  awaiting_availability: ["confirmed", "cancelled"],
  confirmed: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export type BadgeTone = "neutral" | "green" | "gold" | "red" | "blue";

export const ORDER_STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  pending_confirmation: "gold",
  awaiting_availability: "blue",
  confirmed: "blue",
  paid: "green",
  shipped: "blue",
  delivered: "green",
  cancelled: "red",
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function statusLabel(value: string): string {
  return isOrderStatus(value) ? ORDER_STATUS_LABELS[value] : value;
}
