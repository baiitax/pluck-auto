import type { Metadata } from "next";
import { Tags } from "lucide-react";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panels";
import { PriceSubmitForm, type PriceProductOption } from "@/components/admin/price-submit-form";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export const metadata: Metadata = { title: "Prices" };

type HistoryRow = {
  id: string;
  price_ngn: number;
  observed_at: string;
  supplier_products: { supplier_sku: string; supplier_product_name: string } | null;
};

function money(value: number): string {
  return `₦${Number(value).toLocaleString("en-NG")}`;
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Price ledger — submit append-only cost observations for own products and
 * review what has been recorded (RLS: supplier_price_history_supplier_*).
 */
export default async function SupplierPricesPage() {
  const ctx = await getSupplierContext();

  if (ctx.kind === "unauthenticated") {
    return <AccessDenied detail="Your session expired — sign in again." />;
  }
  if (ctx.kind === "denied") return <AccessDenied detail={ctx.detail} />;
  if (ctx.kind === "unconfigured") return <DatabaseWarning />;

  const header = (
    <PageHeader
      title="Prices"
      breadcrumbs={[{ label: "Supplier portal" }, { label: "Prices" }]}
      description="Record what a unit currently costs you. Observations are append-only and feed the procurement cost ledger."
    />
  );

  if (!ctx.supplier) {
    return (
      <>
        {header}
        <EmptyState
          title="No supplier linked"
          description="This login has no supplier record attached yet."
          icon={<Tags className="h-6 w-6" />}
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

  const [productsRes, historyRes] = await Promise.all([
    supabase
      .from("supplier_products")
      .select("id, supplier_sku, supplier_product_name")
      .eq("supplier_id", ctx.supplier.id)
      .order("supplier_product_name")
      .limit(500),
    supabase
      .from("supplier_price_history")
      .select(
        "id, price_ngn, observed_at, supplier_products!inner(supplier_sku, supplier_product_name, supplier_id)",
      )
      .eq("supplier_products.supplier_id", ctx.supplier.id)
      .order("observed_at", { ascending: false })
      .limit(50),
  ]);

  if (productsRes.error || historyRes.error) {
    return (
      <>
        {header}
        <ErrorState
          message={productsRes.error?.message ?? historyRes.error?.message ?? "Query failed."}
          onRetryHref="/admin/supplier/prices"
        />
      </>
    );
  }

  const options: PriceProductOption[] = ((productsRes.data ?? []) as unknown as {
    id: string;
    supplier_sku: string;
    supplier_product_name: string;
  }[]).map((p) => ({
    id: p.id,
    label: `${p.supplier_product_name} · ${p.supplier_sku}`,
  }));

  const history = (historyRes.data ?? []) as unknown as HistoryRow[];

  return (
    <>
      {header}

      <Panel
        title="Record a price"
        description="One observation per product event — the ledger keeps every entry for audit."
      >
        <PriceSubmitForm products={options} />
      </Panel>

      <Panel
        className="mt-6"
        title="Ledger"
        description={`${history.length} most recent observation(s) for ${ctx.supplier.name}.`}
      >
        {history.length === 0 ? (
          <EmptyState
            title="No observations yet"
            description="Prices you record will appear here with the product and timestamp."
            icon={<Tags className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-3 pr-4 font-bold">Product</th>
                  <th className="pb-3 pr-4 font-bold">Your SKU</th>
                  <th className="pb-3 pr-4 text-right font-bold">Unit cost</th>
                  <th className="pb-3 font-bold">Observed</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-b border-border-subtle last:border-0">
                    <td className="py-3 pr-4 font-medium text-ink-900">
                      {row.supplier_products?.supplier_product_name ?? "Product"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12.5px] text-ink-600">
                      {row.supplier_products?.supplier_sku ?? "—"}
                    </td>
                    <td className="py-3 pr-4 text-right font-bold text-ink-950">
                      {money(row.price_ngn)}
                    </td>
                    <td className="whitespace-nowrap py-3 text-ink-500">
                      {formatWhen(row.observed_at)}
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
}
