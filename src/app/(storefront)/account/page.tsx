import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Car,
  Clock3,
  FileText,
  PackageSearch,
  PackageCheck,
  ShieldAlert,
  ShoppingBag,
  Store,
  XCircle,
} from "lucide-react";
import { AccountNav } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";
import { ORDER_STATUS_LABELS, isOrderStatus } from "@/lib/admin/orders";

export const metadata: Metadata = {
  title: "My account",
  description: "Your Pluck Automobile business dashboard — orders, vehicles and verification.",
};

const statusCard: Record<
  string,
  { tone: "gold" | "green" | "red" | "neutral"; icon: React.ReactNode; title: string; body: string }
> = {
  verified: {
    tone: "green",
    icon: <BadgeCheck className="h-5 w-5" />,
    title: "Verified business account",
    body: "Your company is verified — B2B ordering is enabled. Orders are reviewed by our team before any payment request.",
  },
  pending: {
    tone: "gold",
    icon: <Clock3 className="h-5 w-5" />,
    title: "Verification in progress",
    body: "Our team is reviewing your company details. Ordering unlocks automatically once an administrator approves your application — usually within one business day.",
  },
  rejected: {
    tone: "red",
    icon: <XCircle className="h-5 w-5" />,
    title: "Application needs attention",
    body: "Your verification was not approved. Update your details and resubmit, or contact sales to resolve it.",
  },
  unverified: {
    tone: "neutral",
    icon: <ShieldAlert className="h-5 w-5" />,
    title: "Profile incomplete",
    body: "Submit your business details for verification to unlock B2B ordering.",
  },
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

const QUICK_ACTIONS = [
  { href: "/shop", label: "Browse parts", note: "Search the verified catalogue", icon: ShoppingBag },
  {
    href: "/contact#verification",
    label: "Request part verification",
    note: "Part-number & fitment check",
    icon: FileText,
  },
  { href: "/account/vehicles", label: "Manage vehicles", note: "Your garage", icon: Car },
  { href: "/account/profile", label: "Update profile", note: "Company & contact details", icon: Store },
];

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

type OrderLite = {
  id: string;
  order_number: string;
  status: string;
  total_ngn: number;
  created_at: string;
  order_items: { id: string }[];
};

type VehicleRow = {
  id: string;
  make: string;
  model: string;
  year: string | null;
  engine: string | null;
};

/**
 * Buyer dashboard home. All rows come from the signed-in buyer's session
 * under RLS (orders_read_owner / customer_vehicles_self / self profile
 * policies) — no service-role key, no cross-buyer data.
 */
export default async function AccountPage() {
  const buyer = await getCurrentBuyer();

  if (buyer.status === "unconfigured") {
    return (
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-6 text-center">
          <h1 className="font-display text-xl font-extrabold text-amber-900">
            Database not configured
          </h1>
          <p className="mt-2 text-sm text-amber-800">
            Buyer accounts need a Supabase connection. This environment has none.
          </p>
        </div>
      </div>
    );
  }

  if (buyer.status === "signed_out") redirect("/account/login");

  const { profile } = buyer;
  const status = profile?.verification_status ?? "unverified";
  const card = statusCard[status] ?? statusCard.unverified;

  const supabase = await createAccountServerClient();
  let orders: OrderLite[] = [];
  let vehicles: VehicleRow[] = [];
  let loadError: string | null = null;

  if (supabase) {
    const [ordersRes, vehiclesRes] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, status, total_ngn, created_at, order_items(id)")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("customer_vehicles")
        .select("id, make, model, year, engine")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (ordersRes.error || vehiclesRes.error) {
      loadError = ordersRes.error?.message ?? vehiclesRes.error?.message ?? "Query failed.";
    } else {
      orders = (ordersRes.data ?? []) as unknown as OrderLite[];
      vehicles = (vehiclesRes.data ?? []) as unknown as VehicleRow[];
    }
  }

  const activeOrders = orders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled",
  ).length;
  const recent = orders.slice(0, 5);

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            My account
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {profile?.email ?? buyer.userId} · Business dashboard
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6">
        <AccountNav />
      </div>

      {/* Verification status */}
      <div
        className={`rounded-xl border p-5 ${
          status === "verified"
            ? "border-emerald-200 bg-emerald-50/70"
            : status === "rejected"
              ? "border-red-200 bg-red-50/70"
              : status === "pending"
                ? "border-gold-300 bg-gold-50"
                : "border-border-subtle bg-ink-50"
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              status === "verified"
                ? "bg-emerald-100 text-emerald-700"
                : status === "rejected"
                  ? "bg-red-100 text-red-700"
                  : status === "pending"
                    ? "bg-gold-100 text-gold-700"
                    : "bg-white text-ink-500"
            }`}
          >
            {card.icon}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-extrabold text-ink-950">{card.title}</h2>
              <Badge tone={card.tone}>{status}</Badge>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-600">{card.body}</p>
            {profile?.verification_note && status === "rejected" && (
              <p className="mt-2 rounded-lg bg-white/80 px-4 py-3 text-[13px] text-ink-700">
                <strong className="font-semibold">Reviewer note:</strong> {profile.verification_note}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="surface-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">Orders</p>
          <p className="mt-2.5 font-display text-[26px] font-extrabold leading-none text-ink-950">
            {orders.length}
          </p>
          <p className="mt-2.5 text-[12px] text-ink-500">Total orders placed</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
            In progress
          </p>
          <p className="mt-2.5 font-display text-[26px] font-extrabold leading-none text-gold-600">
            {activeOrders}
          </p>
          <p className="mt-2.5 text-[12px] text-ink-500">Awaiting confirmation to delivery</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
            My vehicles
          </p>
          <p className="mt-2.5 font-display text-[26px] font-extrabold leading-none text-ink-950">
            {vehicles.length}
          </p>
          <p className="mt-2.5 text-[12px] text-ink-500">Saved in your garage</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Recent orders */}
        <section className="surface-card p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-brand-700" />
              <h2 className="font-display text-base font-extrabold text-ink-950">
                Recent orders
              </h2>
            </div>
            {orders.length > 0 && (
              <Link
                href="/account/orders"
                className="text-[13px] font-semibold text-brand-700 hover:text-brand-800"
              >
                View all →
              </Link>
            )}
          </div>

          {loadError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
              {loadError}
            </p>
          ) : recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-5 py-8 text-center">
              <Store className="mx-auto h-6 w-6 text-ink-400" />
              <p className="mt-2 text-sm font-semibold text-ink-700">No orders yet</p>
              <p className="mt-1 text-[13px] text-ink-500">
                Parts you order will appear here with live status.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex h-10 items-center rounded-full bg-brand-800 px-5 text-[13px] font-semibold text-white transition hover:bg-brand-700"
              >
                Browse parts
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="flex items-center justify-between gap-4 py-3.5 transition hover:bg-ink-50/60"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] font-bold text-ink-900">
                        {order.order_number}
                      </p>
                      <p className="mt-0.5 text-[12px] text-ink-500">
                        {formatWhen(order.created_at)} · {order.order_items.length}{" "}
                        {order.order_items.length === 1 ? "line" : "lines"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[13px] font-semibold text-ink-900">
                        {money(order.total_ngn)}
                      </span>
                      <Badge
                        tone={
                          isOrderStatus(order.status) || orderStatusTone[order.status]
                            ? (orderStatusTone[order.status] ?? "neutral")
                            : "neutral"
                        }
                      >
                        {isOrderStatus(order.status)
                          ? ORDER_STATUS_LABELS[order.status]
                          : order.status}
                      </Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Profile summary */}
        <aside className="surface-card h-fit p-5 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-brand-700" />
            <h2 className="font-display text-base font-extrabold text-ink-950">
              Business profile
            </h2>
          </div>

          {!profile ? (
            <p className="text-[13px] leading-relaxed text-ink-500">
              No business profile is linked yet —{" "}
              <Link
                href="/account/profile"
                className="font-semibold text-brand-700 underline decoration-brand-300"
              >
                complete your profile
              </Link>{" "}
              to start the verification.
            </p>
          ) : (
            <>
              <dl className="space-y-3 text-[13px]">
                <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
                  <dt className="text-ink-400">Company</dt>
                  <dd className="text-right font-medium text-ink-900">
                    {profile.company_name || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
                  <dt className="text-ink-400">Contact</dt>
                  <dd className="text-right font-medium text-ink-900">
                    {profile.full_name || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
                  <dt className="text-ink-400">Phone</dt>
                  <dd className="text-right font-medium text-ink-900">{profile.phone || "—"}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-400">Address</dt>
                  <dd className="text-right font-medium text-ink-900">
                    {profile.business_address || "—"}
                  </dd>
                </div>
              </dl>
              <Link
                href="/account/profile"
                className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-full border border-ink-200 bg-white text-[12.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                Edit profile
              </Link>
            </>
          )}
        </aside>
      </div>

      {/* Quick actions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="surface-card group flex items-center gap-3 p-4 transition hover:border-brand-300 hover:bg-brand-50/40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <action.icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-bold text-ink-900">
                {action.label}
              </span>
              <span className="block truncate text-[12px] text-ink-500">{action.note}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
