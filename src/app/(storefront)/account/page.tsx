import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Clock3,
  FileText,
  PackageSearch,
  ShieldAlert,
  Store,
  XCircle,
} from "lucide-react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";

export const metadata: Metadata = {
  title: "My account",
  description: "Your Pluck Automobile business profile, verification status and orders.",
};

const statusCard: Record<
  string,
  { tone: "gold" | "green" | "red" | "neutral"; icon: ReactNode; title: string; body: string }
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

const orderStatusLabels: Record<string, string> = {
  pending_confirmation: "Pending confirmation",
  awaiting_availability: "Awaiting availability",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function AccountPage() {
  const buyer = await getCurrentBuyer();

  if (buyer.status === "unconfigured") {
    return (
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-6 text-center">
          <h1 className="font-display text-xl font-extrabold text-amber-900">Database not configured</h1>
          <p className="mt-2 text-sm text-amber-800">
            Buyer accounts need a Supabase connection. This environment has none.
          </p>
        </div>
      </div>
    );
  }

  if (buyer.status === "signed_out") {
    redirect("/account/login");
  }

  const { profile } = buyer;
  const status = profile?.verification_status ?? "unverified";
  const card = statusCard[status] ?? statusCard.unverified;

  // Buyer-scoped order history: the WHERE clause mirrors the intent of
  // migration 0007 — a buyer only ever sees orders attributed to their own
  // customer profile. (Server-side query under the buyer's own session.)
  const orders = profile
    ? await (async () => {
        const client = await createAccountServerClient();
        if (!client) return [] as OrderRow[];
        const { data } = await client
          .from("orders")
          .select("id, order_number, status, total_ngn, created_at, delivery_option")
          .eq("customer_id", profile.id)
          .order("created_at", { ascending: false })
          .limit(25);
        return (data ?? []) as OrderRow[];
      })()
    : [];

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            My account
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {profile?.email ?? buyer.userId} · Business profile & order history
          </p>
        </div>
        <SignOutButton />
      </div>

      {/* Verification status */}
      <div
        className={`mt-7 rounded-xl border p-5 ${
          status === "verified"
            ? "border-emerald-200 bg-emerald-50/70"
            : status === "rejected"
              ? "border-red-200 bg-red-50/70"
              : status === "pending"
                ? "border-gold-300 bg-gold-50/60"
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
              <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-[13px] text-ink-700">
                <strong>Reviewer note:</strong> {profile.verification_note}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Order history */}
        <section className="surface-card p-5 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <PackageSearch className="h-4.5 w-4.5 text-brand-700" />
            <h2 className="font-display text-base font-extrabold text-ink-950">Your orders</h2>
            <span className="ml-auto text-[13px] text-ink-500">{orders.length} shown</span>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-5 py-8 text-center">
              <Store className="mx-auto h-6 w-6 text-ink-400" />
              <p className="mt-2 text-sm font-semibold text-ink-700">No orders yet</p>
              <p className="mt-1 text-[13px] text-ink-500">
                {status === "verified"
                  ? "Parts you order will appear here."
                  : "Orders unlock after your business account is verified."}
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex h-10 items-center rounded-full bg-brand-800 px-5 text-[13px] font-semibold text-white transition hover:bg-brand-700"
              >
                Browse parts
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11.5px] uppercase tracking-wide text-ink-400">
                    <th className="py-2.5 pr-3 font-semibold">Order</th>
                    <th className="py-2.5 pr-3 font-semibold">Date</th>
                    <th className="py-2.5 pr-3 font-semibold">Status</th>
                    <th className="py-2.5 text-right font-semibold">Total (NGN)</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-border-subtle/70 last:border-0">
                      <td className="py-3 pr-3 font-mono text-[12.5px] font-semibold text-ink-800">
                        {o.order_number}
                      </td>
                      <td className="py-3 pr-3 text-ink-600">
                        {new Date(o.created_at).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 pr-3 text-ink-600">
                        {orderStatusLabels[o.status] ?? o.status}
                      </td>
                      <td className="py-3 text-right font-semibold text-ink-900">
                        {Number(o.total_ngn ?? 0).toLocaleString("en-NG")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Profile details */}
        <aside className="surface-card h-fit p-5 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-brand-700" />
            <h2 className="font-display text-base font-extrabold text-ink-950">Business profile</h2>
          </div>

          {!profile ? (
            <p className="text-[13px] leading-relaxed text-ink-500">
              No buyer profile is linked to this sign-in. Business profiles are created through
              registration — <Link href="/account/signup" className="font-semibold text-brand-700">register a business account</Link> to
              order with trade terms.
            </p>
          ) : (
            <dl className="space-y-3 text-[13px]">
              <ProfileRow label="Company" value={profile.company_name} />
              <ProfileRow label="Contact" value={profile.full_name} />
              <ProfileRow label="Phone" value={profile.phone} />
              <ProfileRow label="Email" value={profile.email} />
              <ProfileRow label="RC number" value={profile.rc_number} />
              <ProfileRow label="Address" value={profile.business_address} />
              <ProfileRow
                label="Submitted"
                value={
                  profile.verification_submitted_at
                    ? new Date(profile.verification_submitted_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : null
                }
              />
              <ProfileRow
                label="Verified"
                value={
                  profile.verified_at
                    ? new Date(profile.verified_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : null
                }
              />
            </dl>
          )}
        </aside>
      </div>
    </div>
  );
}

type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  total_ngn: number | null;
  created_at: string;
  delivery_option: string | null;
};

function ProfileRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle/60 pb-2.5 last:border-0 last:pb-0">
      <dt className="shrink-0 text-ink-400">{label}</dt>
      <dd className="text-right font-medium text-ink-800">{value || "—"}</dd>
    </div>
  );
}
