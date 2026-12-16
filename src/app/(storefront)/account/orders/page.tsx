import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PackageCheck, Store } from "lucide-react";
import { AccountNav } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, isOrderStatus } from "@/lib/admin/orders";

export const metadata: Metadata = {
  title: "My orders",
  description: "Your Pluck Automobile order history with live status.",
};

const orderStatusTone: Record<string, "gold" | "green" | "red" | "neutral"> = {
  pending_confirmation: "gold",
  awaiting_availability: "neutral",
  confirmed: "green",
  paid: "green",
  shipped: "green",
  delivered: "green",
  cancelled: "red",
};

type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  total_ngn: number;
  created_at: string;
  delivery_option: string;
  order_items: { id: string }[];
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function money(value: number | null): string {
  return `₦${Number(value ?? 0).toLocaleString("en-NG")}`;
}

function pick(params: Record<string, string | string[] | undefined>, key: string): string {
  const v = params[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/**
 * Buyer order history — rows come only from the signed-in buyer's session
 * (orders_read_owner: own rows only). Status filters run client-side over
 * the bounded read.
 */
export default async function AccountOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const buyer = await getCurrentBuyer();
  if (buyer.status === "unconfigured") {
    return (
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-6 text-center">
          <h1 className="font-display text-xl font-extrabold text-amber-900">
            Database not configured
          </h1>
        </div>
      </div>
    );
  }
  if (buyer.status === "signed_out") redirect("/account/login");

  const params = await searchParams;
  const statusFilter = pick(params, "status");

  const supabase = await createAccountServerClient();
  let orders: OrderRow[] = [];
  let loadError: string | null = null;

  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("id, order_number, status, total_ngn, created_at, delivery_option, order_items(id)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) loadError = error.message;
    else orders = (data ?? []) as unknown as OrderRow[];
  }

  const counts = new Map<string, number>();
  for (const o of orders) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
  const rows = statusFilter ? orders.filter((o) => o.status === statusFilter) : orders;

  const chips = [
    { value: "", label: "All", count: orders.length },
    ...ORDER_STATUSES.map((s) => ({
      value: s,
      label: ORDER_STATUS_LABELS[s],
      count: counts.get(s) ?? 0,
    })),
  ];

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            My orders
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {orders.length} order(s) · live status from the fulfilment team
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6">
        <AccountNav />
      </div>

      <section className="surface-card p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <PackageCheck className="h-5 w-5 text-brand-700" />
          <h2 className="font-display text-base font-extrabold text-ink-950">Order history</h2>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {chips.map((chip) => {
            const active = statusFilter === chip.value;
            const href =
              chip.value === ""
                ? "/account/orders"
                : `/account/orders?status=${encodeURIComponent(chip.value)}`;
            return (
              <Link
                key={chip.value || "all"}
                href={href}
                className={`rounded-full border px-3 py-1 text-[12px] font-semibold transition ${
                  active
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-border-subtle bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                {chip.label}{" "}
                <span className={active ? "text-brand-100" : "text-ink-400"}>{chip.count}</span>
              </Link>
            );
          })}
        </div>

        {loadError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
            {loadError}
          </p>
        ) : rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-5 py-8 text-center">
            <Store className="mx-auto h-6 w-6 text-ink-400" />
            <p className="mt-2 text-sm font-semibold text-ink-700">
              {orders.length === 0 ? "No orders yet" : "No orders match this filter"}
            </p>
            <p className="mt-1 text-[13px] text-ink-500">
              {orders.length === 0
                ? "Parts you order will appear here with live status."
                : "Clear the filter to see your full history."}
            </p>
            {orders.length === 0 && (
              <Link
                href="/shop"
                className="mt-4 inline-flex h-10 items-center rounded-full bg-brand-800 px-5 text-[13px] font-semibold text-white transition hover:bg-brand-700"
              >
                Browse parts
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-3 pr-4 font-bold">Order</th>
                  <th className="pb-3 pr-4 font-bold">Placed</th>
                  <th className="pb-3 pr-4 font-bold">Items</th>
                  <th className="pb-3 pr-4 text-right font-bold">Total</th>
                  <th className="pb-3 pr-4 font-bold">Status</th>
                  <th className="pb-3 font-bold text-right">Detail</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((order) => (
                  <tr key={order.id} className="border-b border-border-subtle last:border-0">
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-[13px] font-bold text-ink-900">
                        {order.order_number}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-ink-500">
                        {order.delivery_option === "pickup" ? "Pickup" : "Delivery"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 text-ink-600">
                      {formatWhen(order.created_at)}
                    </td>
                    <td className="py-3.5 pr-4 text-ink-600">
                      {order.order_items.length}{" "}
                      {order.order_items.length === 1 ? "line" : "lines"}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-semibold text-ink-900">
                      {money(order.total_ngn)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge tone={orderStatusTone[order.status] ?? "neutral"}>
                        {isOrderStatus(order.status)
                          ? ORDER_STATUS_LABELS[order.status]
                          : order.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="inline-flex h-8 items-center rounded-full border border-ink-200 bg-white px-3.5 text-[12px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
