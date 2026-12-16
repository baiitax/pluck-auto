import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  LayoutDashboard,
  Tags,
  Warehouse,
} from "lucide-react";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export const metadata: Metadata = { title: "Account" };

type SupplierDetail = {
  id: string;
  name: string;
  slug: string;
  note: string;
  created_at: string;
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

const PORTAL_PAGES = [
  {
    href: "/admin/supplier",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "KPIs, mapping health, activity and price insights.",
  },
  {
    href: "/admin/supplier/products",
    label: "Products",
    icon: Boxes,
    description: "Add, edit and filter your SKUs; suggest catalogue mappings.",
  },
  {
    href: "/admin/supplier/prices",
    label: "Prices",
    icon: Tags,
    description: "Record cost observations and export your ledger.",
  },
];

/** Supplier account — profile, portal access and page directory. */
export default async function SupplierAccountPage() {
  const ctx = await getSupplierContext();

  if (ctx.kind === "unauthenticated") {
    return <AccessDenied detail="Your session expired — sign in again." />;
  }
  if (ctx.kind === "denied") return <AccessDenied detail={ctx.detail} />;
  if (ctx.kind === "unconfigured") return <DatabaseWarning />;

  const header = (
    <PageHeader
      title="Account"
      breadcrumbs={[{ label: "Supplier portal" }, { label: "Account" }]}
      description="Your supplier record, login details and the portal areas this account can reach."
    />
  );

  if (!ctx.supplier) {
    return (
      <>
        {header}
        <EmptyState
          title="No supplier linked"
          description="This login has no supplier record attached yet. Ask an administrator to link your account from the Staff page."
          icon={<Warehouse className="h-6 w-6" />}
        />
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

  const { data, error } = await supabase
    .from("suppliers")
    .select("id, name, slug, note, created_at")
    .eq("id", ctx.supplier.id)
    .maybeSingle();

  if (error) {
    return (
      <>
        {header}
        <ErrorState message={error.message} onRetryHref="/admin/supplier/account" />
      </>
    );
  }

  const supplier = data as SupplierDetail | null;

  return (
    <>
      {header}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel
            title="Supplier record"
            description="The supplier this login is linked to — all portal data is scoped to it."
          >
            <div className="flex items-start gap-4">
              <span
                aria-hidden
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-800 font-display text-lg font-extrabold text-gold-300"
              >
                {supplier?.name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join("")
                  .toUpperCase() || "?"}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-extrabold text-ink-950">
                  {supplier?.name}
                </h2>
                <p className="mt-0.5 font-mono text-[12.5px] text-ink-500">
                  slug: {supplier?.slug}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <StatusBadge tone="green">Active</StatusBadge>
                  <StatusBadge tone="blue">SUPPLIER role</StatusBadge>
                  {supplier?.created_at && (
                    <span className="text-[12px] text-ink-400">
                      portal since {formatWhen(supplier.created_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {supplier?.note && (
              <p className="mt-4 rounded-lg border border-border-subtle bg-surface-warm px-4 py-3 text-[13px] leading-relaxed text-ink-600">
                <span className="font-bold text-ink-700">Reference note: </span>
                {supplier.note}
              </p>
            )}
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border-subtle px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Supplier ID
                </dt>
                <dd className="mt-1 truncate font-mono text-[12.5px] font-semibold text-ink-800">
                  {supplier?.id}
                </dd>
              </div>
              <div className="rounded-lg border border-border-subtle px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Mapped through
                </dt>
                <dd className="mt-1 text-[13px] font-semibold text-ink-800">
                  Procurement review (approve / reject)
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Portal pages" description="Areas this account can reach.">
            <ul className="space-y-3">
              {PORTAL_PAGES.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-white px-4 py-3.5 transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-600 group-hover:bg-brand-50 group-hover:text-brand-700"
                    >
                      <page.icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-bold text-ink-900">
                        {page.label}
                      </span>
                      <span className="block text-[12px] text-ink-500">{page.description}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:text-brand-700"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <Panel title="Login details" description="The credentials this portal uses.">
            <dl className="space-y-3.5">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Name
                </dt>
                <dd className="mt-1 text-[14px] font-bold text-ink-900">
                  {ctx.staff.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Email
                </dt>
                <dd className="mt-1 break-all text-[13.5px] font-semibold text-ink-800">
                  {ctx.staff.email}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Access gate
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-800">
                  <BadgeCheck aria-hidden className="h-4 w-4 text-brand-600" />
                  /admin/login → supplier portal
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Status
                </dt>
                <dd className="mt-1">
                  <StatusBadge tone="green">Active — can sign in</StatusBadge>
                </dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-border-subtle pt-4">
              <SignOutButton />
            </div>
          </Panel>

          <Panel title="Need a change?" description="Portal administration lives with the procurement team.">
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-600">
              <li className="flex gap-2">
                <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
                Wrong supplier linked? An administrator updates it from the Staff page.
              </li>
              <li className="flex gap-2">
                <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
                Mapping decisions (approved / rejected) come from procurement.
              </li>
              <li className="flex gap-2">
                <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
                Price history is append-only — corrections are new observations.
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
