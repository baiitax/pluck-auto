import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { AccountNav } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";
import { ORDER_STATUS_LABELS, isOrderStatus } from "@/lib/admin/orders";

export const metadata: Metadata = { title: "Order detail" };

const HAPPY_PATH = [
  "pending_confirmation",
  "awaiting_availability",
  "confirmed",
  "paid",
  "shipped",
  "delivered",
] as const;

const orderStatusTone: Record<string, "gold" | "green" | "red" | "neutral"> = {
  pending_confirmation: "gold",
  awaiting_availability: "neutral",
  confirmed: "green",
  paid: "green",
  shipped: "green",
  delivered: "green",
  cancelled: "red",
};

type OrderItem = {
  id: string;
  product_name: string;
  part_number: string | null;
  quantity: number;
  unit_price_ngn: number | null;
  price_status: string;
};

type OrderDetail = {
  id: string;
  order_number: string;
  status: string;
  full_name: string;
  phone: string;
  email: string;
  address: string | null;
  state: string | null;
  city: string | null;
  delivery_option: string;
  payment_method: string;
  subtotal_ngn: number;
  total_ngn: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItem[];
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function money(value: number | null): string {
  return `₦${Number(value ?? 0).toLocaleString("en-NG")}`;
}

/**
 * Single order for the signed-in buyer. RLS (orders_read_owner) returns
 * nothing for orders that are not the buyer's own — a foreign id renders
 * 404, never someone else's data.
 */
export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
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

  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createAccountServerClient();
  if (!supabase) notFound();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, full_name, phone, email, address, state, city, delivery_option, payment_method, subtotal_ngn, total_ngn, notes, created_at, updated_at, order_items(id, product_name, part_number, quantity, unit_price_ngn, price_status)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) notFound();
  const order = data as unknown as OrderDetail;

  const cancelled = order.status === "cancelled";
  const currentIndex = HAPPY_PATH.indexOf(order.status as (typeof HAPPY_PATH)[number]);

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            Order {order.order_number}
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Placed {formatWhen(order.created_at)} · last updated {formatWhen(order.updated_at)}
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6">
        <AccountNav />
      </div>

      <div className="mb-4">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700 hover:text-brand-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
        </Link>
      </div>

      {/* Status timeline */}
      <section className="surface-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-brand-700" />
            <h2 className="font-display text-base font-extrabold text-ink-950">Status</h2>
          </div>
          <Badge tone={orderStatusTone[order.status] ?? "neutral"}>
            {isOrderStatus(order.status) ? ORDER_STATUS_LABELS[order.status] : order.status}
          </Badge>
        </div>

        {cancelled ? (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
            This order was cancelled. Questions?{" "}
            <Link href="/contact" className="font-semibold underline">
              Contact sales
            </Link>
            .
          </p>
        ) : (
          <ol className="mt-5 flex flex-wrap gap-x-1 gap-y-3">
            {HAPPY_PATH.map((step, i) => {
              const reached = currentIndex >= 0 && i <= currentIndex;
              const current = i === currentIndex;
              return (
                <li key={step} className="flex items-center">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                      reached
                        ? "border-brand-700 bg-brand-700 text-white"
                        : "border-ink-200 bg-white text-ink-400"
                    } ${current ? "ring-2 ring-gold-400/60" : ""}`}
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`ml-1.5 mr-2 text-[12px] font-semibold ${
                      reached ? "text-ink-900" : "text-ink-400"
                    }`}
                  >
                    {ORDER_STATUS_LABELS[step]}
                  </span>
                  {i < HAPPY_PATH.length - 1 && (
                    <span
                      className={`mr-2 hidden h-px w-6 sm:block ${
                        reached && currentIndex > i ? "bg-brand-600" : "bg-ink-200"
                      }`}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Items */}
        <section className="surface-card p-5 md:p-6">
          <h2 className="mb-4 font-display text-base font-extrabold text-ink-950">
            Items ({order.order_items.length})
          </h2>
          {order.order_items.length === 0 ? (
            <p className="text-[13px] text-ink-500">No line items were recorded on this order.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-2.5 pr-4 font-bold">Item</th>
                    <th className="pb-2.5 pr-4 font-bold">Part no.</th>
                    <th className="pb-2.5 pr-4 text-right font-bold">Qty</th>
                    <th className="pb-2.5 text-right font-bold">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {order.order_items.map((item) => (
                    <tr key={item.id} className="border-b border-border-subtle last:border-0">
                      <td className="py-3 pr-4 font-medium text-ink-900">{item.product_name}</td>
                      <td className="py-3 pr-4 font-mono text-[12px] text-ink-600">
                        {item.part_number ?? "—"}
                      </td>
                      <td className="py-3 pr-4 text-right">{item.quantity}</td>
                      <td className="py-3 text-right">
                        {item.unit_price_ngn == null ? (
                          <span className="text-[12px] text-ink-400">price on request</span>
                        ) : (
                          money(item.unit_price_ngn)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {order.notes && (
            <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-[13px] text-ink-700">
              <strong className="font-semibold">Your note:</strong> {order.notes}
            </p>
          )}
        </section>

        {/* Summary */}
        <aside className="surface-card h-fit p-5 md:p-6">
          <h2 className="mb-4 font-display text-base font-extrabold text-ink-950">Summary</h2>
          <dl className="space-y-3 text-[13px]">
            <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
              <dt className="text-ink-400">Subtotal</dt>
              <dd className="font-medium text-ink-900">{money(order.subtotal_ngn)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
              <dt className="text-ink-400">Total</dt>
              <dd className="font-bold text-ink-950">{money(order.total_ngn)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
              <dt className="text-ink-400">Delivery</dt>
              <dd className="font-medium text-ink-900">
                {order.delivery_option === "pickup" ? "Pickup" : "Delivery"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
              <dt className="text-ink-400">Payment</dt>
              <dd className="font-medium capitalize text-ink-900">
                {order.payment_method.replace(/_/g, " ")}
              </dd>
            </div>
            <div className="pb-1">
              <dt className="text-ink-400">Ship to</dt>
              <dd className="mt-1 font-medium text-ink-900">
                {order.full_name}
                <br />
                {order.address ?? "—"}
                {order.city ? `, ${order.city}` : ""}
                {order.state ? `, ${order.state}` : ""}
                <br />
                <span className="text-ink-500">{order.phone}</span>
              </dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-border-subtle pt-3 text-[12px] leading-relaxed text-ink-500">
            Status updates are made by our fulfilment team. Need a change?{" "}
            <Link href="/contact" className="font-semibold text-brand-700">
              Contact us
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
