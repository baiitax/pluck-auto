import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Search, ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { OrderStatusForm, type StatusOption } from "@/components/admin/order-status-form";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  ORDER_TRANSITIONS,
  isOrderStatus,
} from "@/lib/admin/orders";

export const metadata: Metadata = { title: "Orders" };

/** Bounded read — the order queue is paged once volumes grow. */
const MAX_ROWS = 200;

type OrderItemRow = {
  id: string;
  product_name: string;
  part_number: string | null;
  quantity: number;
  unit_price_ngn: number | null;
  price_status: string;
};

type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string | null;
  full_name: string;
  phone: string;
  email: string;
  address: string | null;
  state: string | null;
  city: string | null;
  delivery_option: "pickup" | "delivery";
  payment_method: string;
  status: string;
  subtotal_ngn: number;
  total_ngn: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItemRow[];
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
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
 * Order operations queue (admin portal build-out, Batch 1).
 *
 * Reads run under the staff session (orders.read via orders_read_owner).
 * Status transitions are server actions gated by orders.write; the
 * orders_update RLS policy and the order_status_guard trigger (migration
 * 0008) independently enforce permission and workflow.
 */
export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await guardPage("orders.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const params = await searchParams;
  const statusFilter = pick(params, "status");
  const query = pick(params, "q").trim().toLowerCase();
  const selectedOrderId = pick(params, "order");
  const canWrite = access.kind === "ready" && access.staff.permissions.includes("orders.write");

  const header = (
    <PageHeader
      title="Orders"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Commerce" },
        { label: "Orders" },
      ]}
      description="B2B order queue with status transitions. Orders enter as pending confirmation and move forward through availability, confirmation, payment and fulfilment — the database refuses transitions outside that workflow."
    />
  );

  if (access.kind === "unconfigured") {
    return (
      <>
        {header}
        <DatabaseWarning />
      </>
    );
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return (
      <>
        {header}
        <DatabaseWarning />
      </>
    );
  }

  try {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, order_number, customer_id, full_name, phone, email, address, state, city, delivery_option, payment_method, status, subtotal_ngn, total_ngn, notes, created_at, updated_at, order_items(id, product_name, part_number, quantity, unit_price_ngn, price_status)",
      )
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS);

    if (error) {
      return (
        <>
          {header}
          <ErrorState message={error.message} onRetryHref="/admin/orders" />
        </>
      );
    }

    const all = (data ?? []) as unknown as OrderRow[];

    const counts = new Map<string, number>();
    for (const o of all) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);

    const rows = all.filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false;
      if (!query) return true;
      return (
        o.order_number.toLowerCase().includes(query) ||
        o.full_name.toLowerCase().includes(query) ||
        o.email.toLowerCase().includes(query)
      );
    });

    const selected = selectedOrderId ? all.find((o) => o.id === selectedOrderId) : undefined;

    const chips = [
      { value: "", label: "All", count: all.length },
      ...ORDER_STATUSES.map((s) => ({
        value: s,
        label: ORDER_STATUS_LABELS[s],
        count: counts.get(s) ?? 0,
      })),
    ];

    return (
      <>
        {header}

        {selected && (
          <Panel
            title={`Order ${selected.order_number}`}
            description={`Placed ${formatWhen(selected.created_at)} · last updated ${formatWhen(selected.updated_at)}`}
            action={
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-700 hover:text-brand-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to queue
              </Link>
            }
          >
            <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                        <th className="pb-2.5 pr-4 font-bold">Item</th>
                        <th className="pb-2.5 pr-4 font-bold">Part no.</th>
                        <th className="pb-2.5 pr-4 text-right font-bold">Qty</th>
                        <th className="pb-2.5 pr-4 text-right font-bold">Unit</th>
                        <th className="pb-2.5 font-bold">Price status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.order_items.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-4 text-ink-500">
                            No line items were recorded on this order.
                          </td>
                        </tr>
                      ) : (
                        selected.order_items.map((item) => (
                          <tr key={item.id} className="border-b border-border-subtle last:border-0">
                            <td className="py-2.5 pr-4 font-medium text-ink-900">
                              {item.product_name}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[12px] text-ink-600">
                              {item.part_number ?? "—"}
                            </td>
                            <td className="py-2.5 pr-4 text-right">{item.quantity}</td>
                            <td className="py-2.5 pr-4 text-right">
                              {item.unit_price_ngn == null ? "—" : money(item.unit_price_ngn)}
                            </td>
                            <td className="py-2.5 text-[12px] text-ink-500">
                              {item.price_status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                {selected.notes && (
                  <p className="rounded-lg bg-ink-50 px-4 py-3 text-[13px] text-ink-700">
                    <strong className="font-semibold">Buyer note:</strong> {selected.notes}
                  </p>
                )}
              </div>

              <aside className="space-y-4">
                <div className="rounded-xl border border-border-subtle bg-surface p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                    Status
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusBadge
                      tone={
                        isOrderStatus(selected.status) ? ORDER_STATUS_TONES[selected.status] : "neutral"
                      }
                    >
                      {isOrderStatus(selected.status)
                        ? ORDER_STATUS_LABELS[selected.status]
                        : selected.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-3">
                    {canWrite ? (
                      <OrderStatusForm
                        orderId={selected.id}
                        from={selected.status}
                        options={(
                          isOrderStatus(selected.status)
                            ? ORDER_TRANSITIONS[selected.status]
                            : []
                        ).map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] })) as StatusOption[]}
                      />
                    ) : (
                      <p className="text-[12px] text-ink-500">
                        Status changes require the orders.write permission.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface p-4 text-[13px]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                    Buyer
                  </p>
                  <p className="mt-2 font-semibold text-ink-900">{selected.full_name}</p>
                  <p className="text-ink-600">{selected.email}</p>
                  <p className="text-ink-600">{selected.phone}</p>
                  <p className="mt-2 text-ink-600">
                    {selected.address ?? "—"}
                    {selected.city ? `, ${selected.city}` : ""}
                    {selected.state ? `, ${selected.state}` : ""}
                  </p>
                  <p className="mt-2 text-[12px] text-ink-500">
                    {selected.delivery_option === "pickup" ? "Pickup" : "Delivery"} ·{" "}
                    {selected.payment_method.replace(/_/g, " ")}
                  </p>
                  <p className="mt-2 border-t border-border-subtle pt-2 font-semibold text-ink-900">
                    Total {money(selected.total_ngn)}{" "}
                    <span className="font-normal text-ink-500">
                      (subtotal {money(selected.subtotal_ngn)})
                    </span>
                  </p>
                </div>
              </aside>
            </div>
          </Panel>
        )}

        <Panel
          title="Order queue"
          description={`${all.length} order(s) · ${counts.get("pending_confirmation") ?? 0} awaiting confirmation · showing ${rows.length} after filters.`}
          action={
            <form method="GET" action="/admin/orders" className="flex items-center gap-2">
              {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  type="search"
                  name="q"
                  defaultValue={pick(params, "q")}
                  placeholder="Order no, buyer, email…"
                  className="h-9 w-52 rounded-lg border border-ink-200 bg-white pl-8 pr-3 text-[12.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50"
                />
              </div>
              <button
                type="submit"
                className="h-9 rounded-lg border border-ink-200 bg-white px-3 text-[12.5px] font-semibold text-ink-700 transition hover:bg-ink-50"
              >
                Search
              </button>
            </form>
          }
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {chips.map((chip) => {
              const active = statusFilter === chip.value;
              const href =
                chip.value === ""
                  ? "/admin/orders"
                  : `/admin/orders?status=${encodeURIComponent(chip.value)}`;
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
                  <span className={active ? "text-brand-100" : "text-ink-400"}>
                    {chip.count}
                  </span>
                </Link>
              );
            })}
          </div>

          {rows.length === 0 ? (
            <EmptyState
              title={all.length === 0 ? "No orders yet" : "No orders match these filters"}
              description={
                all.length === 0
                  ? "Buyer orders from the storefront land here the moment checkout completes."
                  : "Clear the filters to see the full queue."
              }
              icon={<ShoppingCart className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[940px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Order</th>
                    <th className="pb-3 pr-4 font-bold">Buyer</th>
                    <th className="pb-3 pr-4 font-bold">Items</th>
                    <th className="pb-3 pr-4 text-right font-bold">Total</th>
                    <th className="pb-3 pr-4 font-bold">Delivery</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 font-bold text-right">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-border-subtle last:border-0 align-top"
                    >
                      <td className="py-3.5 pr-4">
                        <p className="font-mono text-[13px] font-bold text-ink-900">
                          {order.order_number}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-ink-500">
                          {formatWhen(order.created_at)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink-900">{order.full_name}</p>
                        <p className="text-[12px] text-ink-500">{order.email}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-ink-600">
                        {order.order_items.length}{" "}
                        {order.order_items.length === 1 ? "line" : "lines"}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-semibold text-ink-900">
                        {money(order.total_ngn)}
                      </td>
                      <td className="py-3.5 pr-4 text-[12.5px] text-ink-600">
                        {order.delivery_option === "pickup" ? "Pickup" : "Delivery"}
                        <p className="text-[11.5px] text-ink-400">
                          {order.payment_method.replace(/_/g, " ")}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge
                          tone={isOrderStatus(order.status) ? ORDER_STATUS_TONES[order.status] : "neutral"}
                        >
                          {isOrderStatus(order.status)
                            ? ORDER_STATUS_LABELS[order.status]
                            : order.status}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href={`/admin/orders?order=${order.id}${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}`}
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
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load the order queue." onRetryHref="/admin/orders" />
      </>
    );
  }
}
