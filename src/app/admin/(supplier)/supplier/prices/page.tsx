import type { Metadata } from "next";
import { CheckCircle2, Clock, Percent, Tags, TrendingUp, Wallet } from "lucide-react";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { PageHeader } from "@/components/admin/page-header";
import { PriceLedgerExport } from "@/components/admin/export-csv";
import { Panel } from "@/components/admin/panels";
import { PriceSubmitForm, type PriceProductOption } from "@/components/admin/price-submit-form";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export const metadata: Metadata = { title: "Prices" };

type HistoryRow = {
  id: string;
  price_ngn: number;
  observed_at: string;
  supplier_product_id: string;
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

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}

/**
 * Price ledger — submit append-only cost observations for own products and
 * review what has been recorded (RLS: supplier_price_history_supplier_*).
 * Layout: sticky record form (left) + ledger (right) from lg up, stacked below.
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
        "id, price_ngn, observed_at, supplier_product_id, supplier_products!inner(supplier_sku, supplier_product_name, supplier_id)",
      )
      .eq("supplier_products.supplier_id", ctx.supplier.id)
      .order("observed_at", { ascending: false })
      .limit(500),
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
  const latest = history[0];
  const shown = history.slice(0, 50);
  const prices = history.map((r) => Number(r.price_ngn));
  const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const min = prices.length ? Math.min(...prices) : null;
  const max = prices.length ? Math.max(...prices) : null;
  const covered = new Set(history.map((r) => r.supplier_product_id)).size;
  const totalProducts = options.length;
  const coveragePct = totalProducts > 0 ? Math.round((covered / totalProducts) * 100) : 0;

  return (
    <>
      {header}

      <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Panel
          title="Record a price"
          description="One observation per product event — the ledger keeps every entry for audit."
          className="lg:sticky lg:top-24"
        >
          <PriceSubmitForm products={options} />
        </Panel>

        <Panel
          title="Ledger"
          description={`Most recent observations for ${ctx.supplier.name}.`}
          action={
            <div className="flex items-center gap-2">
              <PriceLedgerExport rows={history} supplierName={ctx.supplier.name} />
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border-subtle bg-surface-warm px-2.5 py-1 text-[11px] font-bold text-ink-600">
                <Tags aria-hidden className="h-3 w-3" />
                {history.length} entr{history.length === 1 ? "y" : "ies"}
              </span>
            </div>
          }
        >
          {history.length === 0 ? (
            <EmptyState
              title="No observations yet"
              description="Prices you record will appear here with the product and timestamp."
              icon={<Tags className="h-5 w-5" />}
            />
          ) : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-warm px-3.5 py-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink-500 ring-1 ring-border-subtle"
                  >
                    <Wallet className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-extrabold leading-none text-ink-950">
                      {money(latest.price_ngn)}
                    </p>
                    <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">
                      Latest cost
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-warm px-3.5 py-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink-500 ring-1 ring-border-subtle"
                  >
                    <Clock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-extrabold leading-none text-ink-950">
                      {formatDate(latest.observed_at)}
                    </p>
                    <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">
                      Last recorded
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-warm px-3.5 py-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink-500 ring-1 ring-border-subtle"
                  >
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-extrabold leading-none text-ink-950">
                      {avg !== null ? money(avg) : "—"}
                    </p>
                    <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">
                      Avg · {min !== null ? money(min) : "—"}–{max !== null ? money(max) : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-warm px-3.5 py-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink-500 ring-1 ring-border-subtle"
                  >
                    <Percent className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-extrabold leading-none text-ink-950">
                      {coveragePct}%
                    </p>
                    <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">
                      Coverage · {covered}/{totalProducts} SKUs
                    </p>
                  </div>
                </div>
              </div>

              {/* Desktop: table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[520px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                      <th className="pb-3 pr-4 font-bold">Product</th>
                      <th className="pb-3 pr-4 text-right font-bold">Unit cost</th>
                      <th className="pb-3 font-bold">Observed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-border-subtle transition-colors last:border-0 hover:bg-ink-50/70"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-ink-900">
                            {row.supplier_products?.supplier_product_name ?? "Product"}
                          </p>
                          <p className="mt-0.5 font-mono text-[11.5px] text-ink-500">
                            {row.supplier_products?.supplier_sku ?? "—"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 text-right">
                          <span className="font-display text-[14px] font-extrabold tabular-nums text-ink-950">
                            {money(row.price_ngn)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-ink-500">
                          {formatWhen(row.observed_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile: cards */}
              <div className="space-y-3 md:hidden">
                {shown.map((row) => (
                  <article
                    key={row.id}
                    className="rounded-xl border border-border-subtle bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold leading-snug text-ink-900">
                        {row.supplier_products?.supplier_product_name ?? "Product"}
                      </p>
                      <p className="shrink-0 font-display text-[15px] font-extrabold tabular-nums text-ink-950">
                        {money(row.price_ngn)}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-border-subtle pt-2.5">
                      <span className="font-mono text-[11.5px] text-ink-500">
                        {row.supplier_products?.supplier_sku ?? "—"}
                      </span>
                      <span className="flex items-center gap-1 text-[11.5px] text-ink-400">
                        <CheckCircle2 aria-hidden className="h-3 w-3" />
                        {formatWhen(row.observed_at)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <p className="mt-4 text-[11.5px] font-semibold text-ink-400">
                Showing the {shown.length} most recent of {history.length} observation
                {history.length === 1 ? "" : "s"} — the full history stays in the
                procurement ledger.
              </p>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
