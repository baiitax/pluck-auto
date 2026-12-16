import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Car,
  ChevronRight,
  Clock3,
  FileText,
  PackageCheck,
  PackageSearch,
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

/** Hero status chip — tuned for the dark welcome banner. */
const heroChip: Record<
  string,
  { label: string; icon: React.ReactNode; cls: string }
> = {
  verified: {
    label: "Verified",
    icon: <BadgeCheck className="h-3.5 w-3.5" />,
    cls: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
  },
  pending: {
    label: "Pending review",
    icon: <Clock3 className="h-3.5 w-3.5" />,
    cls: "bg-gold-400/15 text-gold-300 ring-gold-400/30",
  },
  rejected: {
    label: "Needs attention",
    icon: <XCircle className="h-3.5 w-3.5" />,
    cls: "bg-red-400/15 text-red-300 ring-red-400/30",
  },
  unverified: {
    label: "Unverified",
    icon: <ShieldAlert className="h-3.5 w-3.5" />,
    cls: "bg-white/10 text-ink-200 ring-white/20",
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

function initialsOf(...parts: Array<string | null | undefined>): string {
  const words = parts
    .filter((p): p is string => Boolean(p))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "B";
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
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
  const chip = heroChip[status] ?? heroChip.unverified;
  const displayName = profile?.full_name?.split(/\s+/)[0] || profile?.company_name || null;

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

  const stats = [
    {
      label: "Orders",
      value: orders.length,
      note: "Total orders placed",
      icon: PackageCheck,
      tile: "bg-brand-50 text-brand-700",
      valueCls: "text-ink-950",
    },
    {
      label: "In progress",
      value: activeOrders,
      note: "Awaiting confirmation to delivery",
      icon: Clock3,
      tile: "bg-gold-50 text-gold-700",
      valueCls: "text-gold-600",
    },
    {
      label: "My vehicles",
      value: vehicles.length,
      note: "Saved in your garage",
      icon: Car,
      tile: "bg-ink-100 text-ink-700",
      valueCls: "text-ink-950",
    },
  ];

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      {/* Welcome hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-brand-950 to-ink-950 ring-1 ring-white/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-gold-500/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 font-display text-lg font-extrabold text-ink-950 ring-1 ring-white/25"
            >
              {initialsOf(profile?.full_name, profile?.company_name)}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300">
                Business dashboard
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                My account
              </h1>
              <p className="mt-1.5 text-sm text-ink-300">
                {displayName ? `Welcome back, ${displayName}.` : "Welcome back."}
                {profile?.company_name && profile.company_name !== displayName
                  ? ` ${profile.company_name}`
                  : ""}
              </p>
              {profile?.email && (
                <p className="mt-1 text-[12.5px] text-ink-400">{profile.email}</p>
              )}
              {status === "verified" && (
                <p className="mt-2.5 max-w-lg text-[12.5px] leading-relaxed text-brand-200">
                  B2B ordering enabled — orders are reviewed by our team before any payment
                  request.
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-3 md:items-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold ring-1 ${chip.cls}`}
            >
              {chip.icon}
              {chip.label}
            </span>
            <SignOutButton variant="on-dark" />
          </div>
        </div>
      </section>

      <div className="mt-6">
        <AccountNav />
      </div>

      {/* Verification detail — only when action or waiting is needed;
          the verified state is summarised in the hero instead. */}
      {status !== "verified" && (
        <div
          className={`rounded-xl border p-5 ${
            status === "pending"
              ? "border-gold-300 bg-gold-50"
              : status === "rejected"
                ? "border-red-200 bg-red-50/70"
                : "border-border-subtle bg-ink-50"
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                status === "pending"
                  ? "bg-gold-100 text-gold-700"
                  : status === "rejected"
                    ? "bg-red-100 text-red-700"
                    : "bg-white text-ink-500"
              }`}
            >
              {card.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[15px] font-extrabold text-ink-950">
                  {card.title}
                </h2>
                <Badge tone={card.tone}>{status}</Badge>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-600">{card.body}</p>
              {profile?.verification_note && status === "rejected" && (
                <p className="mt-2 rounded-lg bg-white/80 px-4 py-3 text-[13px] text-ink-700">
                  <strong className="font-semibold">Reviewer note:</strong>{" "}
                  {profile.verification_note}
                </p>
              )}
              {status === "unverified" && (
                <Link
                  href="/account/profile"
                  className="mt-3 inline-flex h-9 items-center rounded-full bg-brand-800 px-4 text-[12.5px] font-semibold text-white transition hover:bg-brand-700"
                >
                  Complete profile
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="surface-card group p-5 transition hover:-translate-y-0.5 hover:shadow-card"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.tile}`}
            >
              <s.icon className="h-5 w-5" />
            </span>
            <p
              className={`mt-4 font-display text-[32px] font-extrabold leading-none ${s.valueCls}`}
            >
              {s.value}
            </p>
            <p className="mt-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
              {s.label}
            </p>
            <p className="mt-1.5 text-[12px] text-ink-500">{s.note}</p>
          </div>
        ))}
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
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:text-brand-800"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" />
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
            <ul className="-mx-2 divide-y divide-border-subtle">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="group flex items-center justify-between gap-4 rounded-xl px-2 py-3.5 transition hover:bg-ink-50/70"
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
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 opacity-0 transition group-hover:opacity-100" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Profile summary */}
        <aside className="surface-card h-fit p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PackageSearch className="h-5 w-5 text-brand-700" />
              <h2 className="font-display text-base font-extrabold text-ink-950">
                Business profile
              </h2>
            </div>
            {profile && (
              <Badge tone={status === "verified" ? "green" : status === "rejected" ? "red" : status === "pending" ? "gold" : "neutral"}>
                {status}
              </Badge>
            )}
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
                <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5">
                  <dt className="text-ink-400">RC number</dt>
                  <dd className="text-right font-medium text-ink-900">
                    {profile.rc_number || "—"}
                  </dd>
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
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 text-[12.5px] font-semibold text-brand-800 transition hover:bg-brand-100"
              >
                Edit profile
                <ChevronRight className="h-3.5 w-3.5" />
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
            className="surface-card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-card"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <action.icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-bold text-ink-900">
                {action.label}
              </span>
              <span className="block truncate text-[12px] text-ink-500">{action.note}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
          </Link>
        ))}
      </div>
    </div>
  );
}
