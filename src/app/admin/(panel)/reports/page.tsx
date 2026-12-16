import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatRow } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";
import type { Permission } from "@/lib/admin/permissions";

export const metadata: Metadata = { title: "Reports" };

type ProductRow = {
  publication_status: string;
  price_status: string;
  price_ngn: number | null;
  image_permission_status: string;
};
type IdentifierRow = { verified: boolean };
type FitmentRow = { verification: string };
type OrderRow = { status: string };
type BuyerRow = { verification_status: string };
type MappingRow = { review_status: string };
type InventoryRow = { status: string; quantity: number | null };

function Restricted({ permission }: { permission: Permission }) {
  return (
    <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] font-medium text-amber-800">
      Restricted — this section requires the {permission} permission.
    </p>
  );
}

/**
 * Reports (admin portal build-out, Batch 2) — read-only aggregations over
 * live rows, gated per section by the underlying table permissions. Every
 * number comes from real database rows; a section the caller cannot read
 * says "Restricted" instead of showing a fabricated zero.
 */
export default async function AdminReportsPage() {
  const access = await guardPage("reports.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Reports"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Intelligence" },
        { label: "Reports" },
      ]}
      description="Read-only aggregations computed from live database rows — catalogue readiness, order volume, buyer pipeline, supplier coverage and stock posture. No estimated or fabricated analytics."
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

  const can = (p: Permission) =>
    access.kind === "ready" && access.staff.permissions.includes(p);

  const read = <T,>(promise: PromiseLike<{ data: unknown; error: { message: string } | null }>) =>
    promise.then((r) => {
      if (r.error) throw new Error(r.error.message);
      return (r.data ?? []) as T[];
    });

  try {
    const [products, identifiers, fitments] = await Promise.all([
      read<ProductRow>(
        supabase
          .from("products")
          .select("publication_status, price_status, price_ngn, image_permission_status")
          .limit(1000),
      ),
      read<IdentifierRow>(supabase.from("product_identifiers").select("verified").limit(2000)),
      read<FitmentRow>(supabase.from("product_fitments").select("verification").limit(2000)),
    ]);

    const orders: OrderRow[] = can("orders.read")
      ? await read<OrderRow>(
          supabase.from("orders").select("status").limit(1000),
        )
      : [];
    const buyers: BuyerRow[] = can("buyers.read")
      ? await read<BuyerRow>(
          supabase.from("customer_profiles").select("verification_status").limit(1000),
        )
      : [];
    const mappings: MappingRow[] = can("suppliers.read")
      ? await read<MappingRow>(
          supabase.from("supplier_products").select("review_status").limit(1000),
        )
      : [];
    const inventory: InventoryRow[] = can("inventory.read")
      ? await read<InventoryRow>(
          supabase.from("inventory_balances").select("status, quantity").limit(1000),
        )
      : [];

    const count = (rows: { length: number }) => rows.length;
    const by = (rows: readonly { [k: string]: unknown }[], key: string) =>
      rows.reduce<Record<string, number>>((acc, r) => {
        const v = r[key];
        const k = typeof v === "string" ? v : "unknown";
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {});

    const published = products.filter((p) => p.publication_status === "published").length;
    const awaiting = products.filter(
      (p) => p.publication_status === "awaiting_verification",
    ).length;
    const withPrice = products.filter(
      (p) => p.price_ngn != null && p.price_status === "verified",
    ).length;
    const approvedImage = products.filter(
      (p) => p.image_permission_status === "cleared" || p.image_permission_status === "licensed",
    ).length;
    const fitVerified = fitments.filter((f) => f.verification === "verified").length;
    const idVerified = identifiers.filter((i) => i.verified).length;

    const orderStatus = by(orders, "status");
    const buyerStatus = by(buyers, "verification_status");
    const mappingStatus = by(mappings, "review_status");
    const inventoryStatus = by(inventory, "status");

    const fmtKey = (k: string) => k.replace(/_/g, " ");

    return (
      <>
        {header}

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Catalogue readiness"
            description={`${count(products)} product rows analysed.`}
          >
            <StatRow label="Published" value={`${published} of ${products.length}`} href="/admin/products" />
            <StatRow label="Awaiting verification" value={awaiting} />
            <StatRow label="Verified selling price" value={`${withPrice} of ${products.length}`} href="/admin/pricing" />
            <StatRow label="Approved images" value={`${approvedImage} of ${products.length}`} />
            <StatRow
              label="Identifier verification"
              value={`${idVerified} of ${identifiers.length}`}
            />
            <StatRow
              label="Fitment verification"
              value={`${fitVerified} verified · ${fitments.length - fitVerified} not`}
            />
          </Panel>

          <Panel title="Order volume" description="Counts by current status.">
            {!can("orders.read") ? (
              <Restricted permission="orders.read" />
            ) : orders.length === 0 ? (
              <EmptyState title="No orders yet" description="Order rows will appear here." />
            ) : (
              Object.entries(orderStatus)
                .sort((a, b) => b[1] - a[1])
                .map(([status, n]) => (
                  <StatRow
                    key={status}
                    label={fmtKey(status)}
                    value={n}
                    href={`/admin/orders?status=${encodeURIComponent(status)}`}
                  />
                ))
            )}
          </Panel>

          <Panel title="Buyer pipeline" description="Verification status of business buyers.">
            {!can("buyers.read") ? (
              <Restricted permission="buyers.read" />
            ) : buyers.length === 0 ? (
              <EmptyState title="No buyer profiles yet" description="Registrations appear here." />
            ) : (
              Object.entries(buyerStatus)
                .sort((a, b) => b[1] - a[1])
                .map(([status, n]) => (
                  <StatRow key={status} label={fmtKey(status)} value={n} href="/admin/buyers" />
                ))
            )}
          </Panel>

          <Panel title="Supplier mapping coverage" description="Review state of supplier SKUs.">
            {!can("suppliers.read") ? (
              <Restricted permission="suppliers.read" />
            ) : mappings.length === 0 ? (
              <EmptyState title="No supplier SKUs imported" description="Imports appear here." />
            ) : (
              Object.entries(mappingStatus)
                .sort((a, b) => b[1] - a[1])
                .map(([status, n]) => (
                  <StatRow key={status} label={fmtKey(status)} value={n} href="/admin/suppliers" />
                ))
            )}
          </Panel>

          <Panel title="Inventory posture" description="Pluck-owned stock balances by status.">
            {!can("inventory.read") ? (
              <Restricted permission="inventory.read" />
            ) : inventory.length === 0 ? (
              <EmptyState title="No balance records" description="Record balances on the Inventory page." />
            ) : (
              Object.entries(inventoryStatus)
                .sort((a, b) => b[1] - a[1])
                .map(([status, n]) => (
                  <StatRow key={status} label={fmtKey(status)} value={n} href="/admin/inventory" />
                ))
            )}
          </Panel>

          <Panel
            title="Export"
            description="CSV export with audit logging of exports lands with the export pipeline — numbers here are view-only until then."
          >
            <p className="flex items-center gap-2 text-[13px] text-ink-500">
              <BarChart3 className="h-4 w-4 text-ink-400" /> No export path is wired yet — this
              page never offers a button that does nothing.
            </p>
          </Panel>
        </div>
      </>
    );
  } catch (err) {
    return (
      <>
        {header}
        <ErrorState
          message={err instanceof Error ? err.message : "Could not load reports."}
          onRetryHref="/admin/reports"
        />
      </>
    );
  }
}
