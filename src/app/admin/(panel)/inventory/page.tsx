import type { Metadata } from "next";
import { Warehouse } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { InventoryAdjustForm } from "@/components/admin/inventory-adjust-form";
import { InventoryRecordForm } from "@/components/admin/inventory-record-form";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Inventory" };

type BalanceRow = {
  id: string;
  product_id: string;
  quantity: number | null;
  status: string;
  observed_at: string;
  updated_at: string;
  products: { name: string; slug: string } | null;
};

type ProductLite = { id: string; name: string; slug: string };

const STATUS_TONE: Record<string, "green" | "gold" | "red" | "blue" | "neutral"> = {
  in_stock: "green",
  low_stock: "gold",
  out_of_stock: "red",
  on_request: "blue",
  unknown: "neutral",
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Inventory balances (admin portal build-out, Batch 2) — Pluck-owned stock
 * only. Supplier-backed availability lives with suppliers and is never
 * merged into these quantities (locked hybrid model). Adjustments and
 * first-time recordings are server actions gated by inventory.write; the
 * inventory_insert/inventory_update RLS policies (migration 0009) enforce
 * the same permission in the database.
 */
export default async function AdminInventoryPage() {
  const access = await guardPage("inventory.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Inventory"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Operations" },
        { label: "Inventory" },
      ]}
      description="Pluck-owned physical stock balances per product. Supplier availability is tracked separately on the Suppliers page and never combined with these quantities."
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

  const canWrite = access.kind === "ready" && access.staff.permissions.includes("inventory.write");

  try {
    const [balancesRes, productsRes] = await Promise.all([
      supabase
        .from("inventory_balances")
        .select("id, product_id, quantity, status, observed_at, updated_at, products(name, slug)")
        .order("updated_at", { ascending: false })
        .limit(500),
      supabase.from("products").select("id, name, slug").order("name").limit(500),
    ]);

    const firstError = balancesRes.error ?? productsRes.error;
    if (firstError) {
      return (
        <>
          {header}
          <ErrorState message={firstError.message} onRetryHref="/admin/inventory" />
        </>
      );
    }

    const balances = (balancesRes.data ?? []) as unknown as BalanceRow[];
    const products = (productsRes.data ?? []) as unknown as ProductLite[];

    const covered = new Set(balances.map((b) => b.product_id));
    const withoutBalance = products.filter((p) => !covered.has(p.id));

    const alerts = balances.filter(
      (b) => b.status === "low_stock" || b.status === "out_of_stock",
    ).length;

    return (
      <>
        {header}

        <Panel
          title="Stock balances"
          description={`${balances.length} balance record(s) · ${alerts} alert(s) (low or out of stock) · ${withoutBalance.length} product(s) without a balance record.`}
        >
          {balances.length === 0 ? (
            <EmptyState
              title="No balance records yet"
              description="Record the first balance below — stock truth starts with a real count."
              icon={<Warehouse className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Product</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 pr-4 text-right font-bold">Quantity</th>
                    <th className="pb-3 pr-4 font-bold">Observed</th>
                    <th className="pb-3 font-bold">Adjust</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.id} className="border-b border-border-subtle last:border-0 align-top">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink-900">{b.products?.name ?? "—"}</p>
                        <p className="font-mono text-[11.5px] text-ink-500">
                          {b.products?.slug ?? b.product_id}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge tone={STATUS_TONE[b.status] ?? "neutral"}>
                          {b.status.replace(/_/g, " ")}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-semibold text-ink-900">
                        {b.quantity ?? "—"}
                      </td>
                      <td className="whitespace-nowrap py-3.5 text-[12.5px] text-ink-500">
                        {formatWhen(b.observed_at)}
                      </td>
                      <td className="py-3.5">
                        {canWrite ? (
                          <InventoryAdjustForm
                            balanceId={b.id}
                            initialQuantity={b.quantity}
                            initialStatus={b.status}
                          />
                        ) : (
                          <span className="text-[12px] text-ink-400">
                            Requires inventory.write
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Record a balance"
          description="First balance for a product that has none. Quantities are Pluck-owned stock only — leave the quantity blank when the true count is unknown."
        >
          {canWrite ? (
            <InventoryRecordForm
              products={withoutBalance.map((p) => ({ id: p.id, name: p.name }))}
            />
          ) : (
            <p className="text-[13px] text-ink-500">
              Recording balances requires the inventory.write permission.
            </p>
          )}
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load inventory balances." onRetryHref="/admin/inventory" />
      </>
    );
  }
}
