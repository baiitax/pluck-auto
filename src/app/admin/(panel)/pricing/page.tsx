import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { PriceEditorForm } from "@/components/admin/price-editor-form";
import { CostObservationForm, type SkuOption } from "@/components/admin/cost-observation-form";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Pricing" };

const MAX_ROWS = 300;

type ProductPriceRow = {
  id: string;
  name: string;
  slug: string;
  part_number: string | null;
  price_ngn: number | null;
  price_status: string;
  publication_status: string;
};

type CostRow = {
  id: string;
  price_ngn: number;
  currency: string;
  observed_at: string;
  supplier_products: {
    supplier_sku: string;
    suppliers: { name: string } | null;
  } | null;
};

type SkuRow = {
  id: string;
  supplier_sku: string;
  supplier_product_name: string;
  suppliers: { name: string } | null;
};

const PRICE_TONE: Record<string, "green" | "gold" | "neutral"> = {
  verified: "green",
  unverified: "gold",
  unavailable: "neutral",
};

function money(value: number | null): string {
  if (value == null) return "—";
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
 * Pricing (admin portal build-out, Batch 2).
 *
 * Selling prices: pricing.approve holders edit price_ngn/price_status via
 * server action — the products_price_update policy and products_price_guard
 * trigger (migration 0009) confine the write to price columns only.
 * Supplier cost ledger: staff read via supplier_price_history_staff_read
 * (suppliers.read), append-only writes via supplier_price_history_insert
 * (suppliers.write). Cost rows are internal — never exposed to buyers.
 */
export default async function AdminPricingPage() {
  const access = await guardPage("pricing.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Pricing"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Operations" },
        { label: "Pricing" },
      ]}
      description="Admin-controlled selling prices with an internal supplier cost ledger. Costs are staff-only and never visible to buyers; the storefront only ever shows prices entered here."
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

  const canApprove =
    access.kind === "ready" && access.staff.permissions.includes("pricing.approve");
  const canSeeCost = access.kind === "ready" && access.staff.permissions.includes("suppliers.read");
  const canWriteCost =
    access.kind === "ready" && access.staff.permissions.includes("suppliers.write");

  try {
    const productsRes = await supabase
      .from("products")
      .select("id, name, slug, part_number, price_ngn, price_status, publication_status")
      .order("name")
      .limit(MAX_ROWS);

    if (productsRes.error) {
      return (
        <>
          {header}
          <ErrorState message={productsRes.error.message} onRetryHref="/admin/pricing" />
        </>
      );
    }
    const products = (productsRes.data ?? []) as unknown as ProductPriceRow[];

    let costRows: CostRow[] = [];
    let skus: SkuRow[] = [];
    let costError: string | null = null;

    if (canSeeCost) {
      const [costRes, skuRes] = await Promise.all([
        supabase
          .from("supplier_price_history")
          .select(
            "id, price_ngn, currency, observed_at, supplier_products(supplier_sku, suppliers(name))",
          )
          .order("observed_at", { ascending: false })
          .limit(MAX_ROWS),
        supabase
          .from("supplier_products")
          .select("id, supplier_sku, supplier_product_name, suppliers(name)")
          .order("supplier_sku")
          .limit(MAX_ROWS),
      ]);
      costError = costRes.error?.message ?? skuRes.error?.message ?? null;
      costRows = (costRes.data ?? []) as unknown as CostRow[];
      skus = (skuRes.data ?? []) as unknown as SkuRow[];
    }

    if (costError) {
      return (
        <>
          {header}
          <ErrorState message={costError} onRetryHref="/admin/pricing" />
        </>
      );
    }

    const priced = products.filter((p) => p.price_ngn != null).length;
    const verified = products.filter((p) => p.price_status === "verified").length;

    return (
      <>
        {header}

        <Panel
          title="Selling prices"
          description={`${products.length} product(s) · ${priced} with an amount · ${verified} verified. Empty amount clears the price and marks it unavailable.`}
        >
          {!canApprove && (
            <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] font-medium text-amber-800">
              Read-only view — changing prices requires the pricing.approve permission.
            </p>
          )}
          {products.length === 0 ? (
            <EmptyState
              title="No products"
              description="The catalogue is empty."
              icon={<Tags className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Product</th>
                    <th className="pb-3 pr-4 font-bold">Publication</th>
                    <th className="pb-3 pr-4 text-right font-bold">Price</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 font-bold">Editor</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b border-border-subtle last:border-0 align-top">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-ink-900">{p.name}</p>
                        <p className="font-mono text-[11.5px] text-ink-500">
                          {p.part_number ?? p.slug}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-[12px] text-ink-500">
                        {p.publication_status.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold text-ink-900">
                        {money(p.price_ngn)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge tone={PRICE_TONE[p.price_status] ?? "neutral"}>
                          {p.price_status}
                        </StatusBadge>
                      </td>
                      <td className="py-3">
                        {canApprove ? (
                          <PriceEditorForm
                            productId={p.id}
                            initialPrice={p.price_ngn}
                            initialStatus={p.price_status}
                          />
                        ) : (
                          <span className="text-[12px] text-ink-400">Requires pricing.approve</span>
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
          title="Supplier cost ledger"
          description="Internal, append-only cost observations — staff-only, never exposed to buyers or the storefront."
        >
          {!canSeeCost ? (
            <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] font-medium text-amber-800">
              Restricted — the supplier cost ledger requires the suppliers.read permission.
            </p>
          ) : (
            <>
              {costRows.length === 0 ? (
                <EmptyState
                  title="No cost observations yet"
                  description="Record the first observation below — the ledger only ever holds real observed costs."
                  icon={<Tags className="h-5 w-5" />}
                />
              ) : (
                <div className="mb-5 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                        <th className="pb-3 pr-4 font-bold">Observed</th>
                        <th className="pb-3 pr-4 font-bold">Supplier</th>
                        <th className="pb-3 pr-4 font-bold">Supplier SKU</th>
                        <th className="pb-3 text-right font-bold">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {costRows.map((row) => (
                        <tr key={row.id} className="border-b border-border-subtle last:border-0">
                          <td className="whitespace-nowrap py-3 pr-4 text-[12.5px] text-ink-600">
                            {formatWhen(row.observed_at)}
                          </td>
                          <td className="py-3 pr-4 text-[12.5px] text-ink-700">
                            {row.supplier_products?.suppliers?.name ?? "—"}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[12px] text-ink-700">
                            {row.supplier_products?.supplier_sku ?? "—"}
                          </td>
                          <td className="py-3 text-right font-semibold text-ink-900">
                            {money(row.price_ngn)}{" "}
                            <span className="font-normal text-ink-400">{row.currency}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {canWriteCost ? (
                <div>
                  <p className="mb-2 text-[12.5px] font-semibold text-ink-700">
                    Record an observation
                  </p>
                  <CostObservationForm
                    skus={skus.map((s) => ({
                      id: s.id,
                      label: `${s.suppliers?.name ?? "?"} · ${s.supplier_sku}`,
                    })) as SkuOption[]}
                  />
                </div>
              ) : (
                <p className="text-[12.5px] text-ink-500">
                  Recording cost observations requires the suppliers.write permission.
                </p>
              )}
            </>
          )}
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load pricing data." onRetryHref="/admin/pricing" />
      </>
    );
  }
}
