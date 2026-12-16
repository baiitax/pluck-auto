import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  FileSearch,
  History,
  PackageSearch,
  ScrollText,
  ShoppingCart,
  Truck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { KpiCard, Panel, StatusBadge, StatRow } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { getDashboardData, type DashboardData } from "@/lib/admin/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

const QUICK_ACTIONS = [
  {
    href: "/admin/products",
    label: "Manage products",
    icon: PackageSearch,
    pending: false,
    note: "Read-only catalogue overview",
  },
  {
    href: "/admin/suppliers",
    label: "Review suppliers",
    icon: Truck,
    pending: false,
    note: "Supplier records & SKU mapping review",
  },
  {
    href: "/admin/inventory",
    label: "Manage inventory",
    icon: Boxes,
    pending: false,
    note: "Stock balances & adjustments",
  },
  {
    href: "/admin/orders",
    label: "View orders",
    icon: ShoppingCart,
    pending: false,
    note: "Order queue & status transitions",
  },
  {
    href: "/admin/buyers",
    label: "Review buyer applications",
    icon: BadgeCheck,
    pending: false,
    note: "Buyer verification queue",
  },
];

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

function renderKpis(data: DashboardData | null) {
  if (!data || data.source !== "database") {
    const hint = "Database not connected";
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total catalogue products" value="Not configured" hint={hint} />
        <KpiCard label="Published products" value="Not configured" hint={hint} />
        <KpiCard
          label="Products awaiting verification"
          value="Not configured"
          hint={hint}
        />
        <KpiCard label="Registered staff" value="Not configured" hint={hint} />
        <KpiCard label="Active suppliers" value="Not configured" hint={hint} />
        <KpiCard
          label="Total B2B orders"
          value="Not configured"
          hint="B2B ordering module — Phase 02B"
        />
        <KpiCard
          label="Pending buyer applications"
          value="Not configured"
          hint="Buyer verification module — Phase 02B"
        />
        <KpiCard
          label="Inventory alerts"
          value="Not configured"
          hint="Inventory module — Phase 02B"
        />
      </div>
    );
  }

  const { kpis } = data.metrics;
  const toCard = (value: number | string) =>
    value === "not_configured"
      ? "Not configured"
      : value === "restricted"
        ? "Restricted"
        : value;
  const moduleHint = (value: number | string, live: string) =>
    value === "restricted"
      ? "Requires the module's read permission"
      : value === "not_configured"
        ? "Module not built"
        : live;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Total catalogue products"
        value={kpis.catalogueProducts}
        hint="Rows in the products table"
      />
      <KpiCard
        label="Published products"
        value={kpis.publishedProducts}
        hint="Visible in the public storefront"
        tone="gold"
      />
      <KpiCard
        label="Products awaiting verification"
        value={kpis.awaitingVerification}
        hint="Not yet published"
      />
      <KpiCard
        label="Registered staff"
        value={kpis.registeredStaff ?? "Restricted"}
        hint={
          kpis.registeredStaff == null
            ? "Requires staff.read permission"
            : `${data.metrics.staff.active} active`
        }
      />
      <KpiCard
        label="Active suppliers"
        value={kpis.activeSuppliers}
        hint={`${data.metrics.suppliers.total} supplier record(s) total`}
      />
      <KpiCard
        label="Total B2B orders"
        value={toCard(kpis.b2bOrders)}
        hint={moduleHint(kpis.b2bOrders, "Rows in the orders table")}
      />
      <KpiCard
        label="Pending buyer applications"
        value={toCard(kpis.buyerApplications)}
        hint={moduleHint(kpis.buyerApplications, "Awaiting a verification decision")}
      />
      <KpiCard
        label="Inventory alerts"
        value={toCard(kpis.inventoryAlerts)}
        hint={moduleHint(kpis.inventoryAlerts, "Low or out-of-stock balances")}
      />
    </div>
  );
}

function renderProductIntelligence(data: DashboardData) {
  if (data.source !== "database") return null;
  const m = data.metrics;
  return (
    <Panel
      title="Product intelligence"
      description="Derived from the live catalogue tables — not from the bundled seed."
    >
      <StatRow
        label="Total catalogue products"
        value={m.products.total}
        href="/admin/products"
      />
      <StatRow
        label="Publication status"
        value={`${m.products.published} published · ${m.products.awaitingVerification} awaiting · ${m.products.draft} draft`}
      />
      <StatRow
        label="Missing selling prices"
        value={`${m.products.missingSellingPrice} of ${m.products.total}`}
        href="/admin/pricing"
      />
      <StatRow
        label="Missing approved images"
        value={`${m.products.missingApprovedImage} of ${m.products.total}`}
      />
      <StatRow
        label="Unverified product identifiers"
        value={`${m.identifiers.unverified} of ${m.identifiers.total}`}
      />
      <StatRow
        label="Fitment verification"
        value={`${m.fitments.verified} verified · ${m.fitments.approximate} approximate · ${m.fitments.unverified} unverified`}
      />
      <StatRow
        label="Products without supplier mapping"
        value={m.products.withoutSupplierMapping}
      />
      <StatRow
        label="Supplier mapping queue"
        value={`${m.supplierMappings.mapped} mapped · ${m.supplierMappings.pending} pending · ${m.supplierMappings.rejected} rejected`}
        href="/admin/suppliers"
      />
    </Panel>
  );
}

function renderSupplierPanel(data: DashboardData) {
  if (data.source !== "database") return null;
  if (data.supplierPanel.length === 0) {
    return (
      <Panel title="Suppliers">
        <EmptyState
          title="No supplier records"
          description="Suppliers appear here once supplier rows exist in the database."
          icon={<Truck className="h-5 w-5" />}
        />
      </Panel>
    );
  }
  return (
    <Panel
      title="Suppliers"
      description="Supplier-backed sourcing data. Supplier availability is never combined with Pluck-owned inventory."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
              <th className="pb-2.5 pr-4 font-bold">Supplier</th>
              <th className="pb-2.5 pr-4 font-bold">Products referencing</th>
              <th className="pb-2.5 pr-4 font-bold">Mapped</th>
              <th className="pb-2.5 pr-4 font-bold">Pending</th>
              <th className="pb-2.5 pr-4 font-bold">Last observed</th>
              <th className="pb-2.5 font-bold">Integration</th>
            </tr>
          </thead>
          <tbody>
            {data.supplierPanel.map((s) => (
              <tr key={s.id} className="border-b border-border-subtle last:border-0">
                <td className="py-3 pr-4 font-bold text-ink-900">{s.name}</td>
                <td className="py-3 pr-4 text-ink-600">{s.productsReferencing}</td>
                <td className="py-3 pr-4">
                  <StatusBadge tone={s.mapped > 0 ? "green" : "neutral"}>
                    {s.mapped}
                  </StatusBadge>
                </td>
                <td className="py-3 pr-4">
                  <StatusBadge tone={s.pending > 0 ? "gold" : "neutral"}>
                    {s.pending}
                  </StatusBadge>
                </td>
                <td className="py-3 pr-4 text-ink-500">
                  {s.lastObservedAt ? formatWhen(s.lastObservedAt) : "—"}
                </td>
                <td className="py-3 text-[12px] text-ink-500">{s.integrationStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function renderActivity(data: DashboardData) {
  if (data.source !== "database") return null;
  if (data.auditRestricted) {
    return (
      <Panel
        title="Recent activity"
        description="Latest entries from the append-only audit trail (max. 20 shown)."
      >
        <EmptyState
          title="Audit trail restricted"
          description="Viewing recent activity requires the audit.read permission. Your role does not hold it, so no entries are shown — this is a permission restriction, not an empty trail."
          icon={<History className="h-5 w-5" />}
        />
      </Panel>
    );
  }
  return (
    <Panel
      title="Recent activity"
      description="Latest entries from the append-only audit trail (max. 20 shown)."
      action={
        <Link
          href="/admin/audit-logs"
          className="inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:text-brand-800"
        >
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {data.auditEmpty ? (
        <EmptyState
          title="No audit events yet"
          description="The audit trail is established and append-only. Events appear here as administrative actions are performed — this milestone performs no write operations, so the empty state is expected and truthful."
          icon={<History className="h-5 w-5" />}
        />
      ) : (
        <ul className="divide-y divide-border-subtle">
          {data.recentActivity.map((event) => (
            <li key={event.id} className="flex items-start gap-3 py-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <ScrollText className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-ink-900">
                  {event.action}{" "}
                  <span className="font-medium text-ink-500">
                    · {event.entity_type}
                    {event.entity_id ? ` · ${event.entity_id.slice(0, 8)}…` : ""}
                  </span>
                </p>
                <p className="text-[12px] text-ink-400">
                  {formatWhen(event.created_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default async function AdminDashboardPage() {
  const access = await guardPage();

  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  if (access.kind === "unconfigured") {
    return (
      <>
        <PageHeader
          title="Operations dashboard"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Dashboard" }]}
          description="Live catalogue, supplier and administration metrics for Pluck Automobile's B2B operations."
        />
        <div className="space-y-6">
          <DatabaseWarning />
          {renderKpis(null)}
          <p className="rounded-xl border border-border-subtle bg-white p-4 text-[13px] leading-relaxed text-ink-500">
            Every metric above is database-backed. Until Supabase is connected,
            no numbers, records or activity entries are shown — fallback seed
            data is never presented as live production records.
          </p>
        </div>
      </>
    );
  }

  const data = await getDashboardData({
    canReadStaff: access.staff.permissions.includes("staff.read"),
    canReadAudit: access.staff.permissions.includes("audit.read"),
    canReadOrders: access.staff.permissions.includes("orders.read"),
    canReadBuyers: access.staff.permissions.includes("buyers.read"),
    canReadInventory: access.staff.permissions.includes("inventory.read"),
  });

  if (data.source === "unconfigured") {
    return (
      <>
        <PageHeader
          title="Operations dashboard"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Dashboard" }]}
          description="Live catalogue, supplier and administration metrics."
        />
        <DatabaseWarning />
      </>
    );
  }

  if (data.source === "error") {
    return (
      <>
        <PageHeader
          title="Operations dashboard"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Dashboard" }]}
          description="Live catalogue, supplier and administration metrics."
        />
        <ErrorState message={data.message} onRetryHref="/admin" />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Operations dashboard"
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Dashboard" }]}
        description={`Signed in as ${access.staff.fullName} · ${access.staff.roles.join(" · ") || "no role"}. All metrics below are computed from live database records.`}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-[11.5px] font-bold text-brand-700">
            <FileSearch className="h-3.5 w-3.5" /> Live database
          </span>
        }
      />

      <div className="space-y-6">
        {renderKpis(data)}

        <div className="grid gap-6 lg:grid-cols-2">
          {renderProductIntelligence(data)}
          {renderSupplierPanel(data)}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {renderActivity(data)}
          <Panel
            title="Quick actions"
            description="Jump to an operational area. Modules that are not yet implemented are marked Soon."
          >
            <ul className="space-y-2.5">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    className="group flex items-center gap-3 rounded-lg border border-border-subtle bg-surface px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm">
                      <action.icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold text-ink-900">
                        {action.label}
                      </span>
                      <span className="block truncate text-[12px] text-ink-500">
                        {action.note}
                      </span>
                    </span>
                    {action.pending ? (
                      <StatusBadge tone="gold">Soon</StatusBadge>
                    ) : (
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-2 text-[12px] text-ink-400">
              <Users className="h-3.5 w-3.5" />
              Staff provisioning happens through the documented SUPER_ADMIN
              bootstrap — never through a public registration form.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
