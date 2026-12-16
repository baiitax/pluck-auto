import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Clock3,
  PackageCheck,
  Pencil,
  Percent,
  Plus,
  Tags,
  TrendingUp,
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
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export const metadata: Metadata = { title: "Supplier dashboard" };

type ProductRow = {
  id: string;
  supplier_sku: string;
  supplier_product_name: string;
  review_status: string;
  updated_at: string;
};

type PriceRow = {
  id: string;
  price_ngn: number;
  observed_at: string;
  supplier_product_id: string;
  supplier_products: { supplier_sku: string; supplier_product_name: string } | null;
};

function money(value: number | null): string {
  return `₦${Number(value ?? 0).toLocaleString("en-NG")}`;
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Supplier portal overview — KPIs over the linked supplier's own rows only
 * (app-side scoping + migration 0010 RLS as the authoritative backstop).
 */
export default async function SupplierDashboardPage() {
  const ctx = await getSupplierContext();

  if (ctx.kind === "unauthenticated") {
    return <AccessDenied detail="Your session expired — sign in again." />;
  }
  if (ctx.kind === "denied") {
    return <AccessDenied detail={ctx.detail} />;
  }
  if (ctx.kind === "unconfigured") {
    return <DatabaseWarning />;
  }

  const header = (
    <PageHeader
      title={ctx.supplier ? ctx.supplier.name : "Supplier dashboard"}
      breadcrumbs={[{ label: "Supplier portal" }, { label: "Dashboard" }]}
      description={
        ctx.supplier
          ? `Catalogue mappings and cost observations for ${ctx.supplier.name} — everything on this page is scoped to your supplier record.`
          : "Your login is active but no supplier record is linked to it yet."
      }
      actions={
        ctx.supplier ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/supplier/products"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 text-[12.5px] font-bold text-ink-700 transition hover:border-ink-300 hover:bg-ink-50"
            >
              <Pencil aria-hidden className="h-3.5 w-3.5" />
              Manage products
            </Link>
            <Link
              href="/admin/supplier/prices"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-800 px-3.5 text-[12.5px] font-bold text-white transition hover:bg-brand-700"
            >
              <Plus aria-hidden className="h-3.5 w-3.5" />
              Record price
            </Link>
          </div>
        ) : undefined
      }
    />
  );

  if (!ctx.supplier) {
    return (
      <>
        {header}
        <EmptyState
          title="No supplier linked"
          description="This staff login has no supplier record attached. Ask an administrator to link your account to a supplier from the Staff page."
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

  const supplierId = ctx.supplier.id;

  const [productsRes, recentPricesRes, priceCountRes, priceStatsRes] = await Promise.all([
    supabase
      .from("supplier_products")
      .select("id, supplier_sku, supplier_product_name, review_status, updated_at")
      .eq("supplier_id", supplierId)
      .order("updated_at", { ascending: false })
      .limit(500),
    supabase
      .from("supplier_price_history")
      .select(
        "id, price_ngn, observed_at, supplier_product_id, supplier_products!inner(supplier_sku, supplier_product_name, supplier_id)",
      )
      .eq("supplier_products.supplier_id", supplierId)
      .order("observed_at", { ascending: false })
      .limit(6),
    supabase
      .from("supplier_price_history")
      .select("id", { count: "exact", head: true })
      .eq("supplier_products.supplier_id", supplierId),
    supabase
      .from("supplier_price_history")
      .select("price_ngn, supplier_product_id, supplier_products!inner(supplier_id)")
      .eq("supplier_products.supplier_id", supplierId)
      .limit(500),
  ]);

  if (productsRes.error || recentPricesRes.error || priceStatsRes.error) {
    return (
      <>
        {header}
        <ErrorState
          message={
            productsRes.error?.message ??
            recentPricesRes.error?.message ??
            priceStatsRes.error?.message ??
            "Query failed."
          }
          onRetryHref="/admin/supplier"
        />
      </>
    );
  }

  const products = (productsRes.data ?? []) as unknown as ProductRow[];
  const recentPrices = (recentPricesRes.data ?? []) as unknown as PriceRow[];
  const priceCount = priceCountRes.count ?? 0;
  const priceStats = (priceStatsRes.data ?? []) as unknown as Pick<
    PriceRow,
    "price_ngn" | "supplier_product_id"
  >[];

  const mapped = products.filter((p) => p.review_status === "mapped").length;
  const pending = products.filter((p) => p.review_status === "pending").length;
  const rejected = products.filter((p) => p.review_status === "rejected").length;

  const stats = [
    { label: "Catalogue SKUs", value: products.length, icon: Boxes, tile: "bg-brand-50 text-brand-700" },
    { label: "Mapped", value: mapped, icon: PackageCheck, tile: "bg-emerald-50 text-emerald-700" },
    { label: "Pending review", value: pending, icon: Clock3, tile: "bg-gold-50 text-gold-700" },
    { label: "Price observations", value: priceCount, icon: Tags, tile: "bg-ink-100 text-ink-700" },
  ];

  // Price insights (honest aggregates over the caller's own observations).
  const prices = priceStats.map((r) => Number(r.price_ngn));
  const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const min = prices.length ? Math.min(...prices) : null;
  const max = prices.length ? Math.max(...prices) : null;
  const covered = new Set(priceStats.map((r) => r.supplier_product_id)).size;
  const coveragePct = products.length > 0 ? Math.round((covered / products.length) * 100) : 0;

  // Merged activity feed: latest catalogue changes + latest price records.
  type Activity = { key: string; kind: "product" | "price"; title: string; meta: string; at: string };
  const activity: Activity[] = [
    ...products.slice(0, 4).map((p) => ({
      key: `p-${p.id}`,
      kind: "product" as const,
      title: p.supplier_product_name,
      meta: `${p.supplier_sku} · ${p.review_status}`,
      at: p.updated_at,
    })),
    ...recentPrices.slice(0, 4).map((r) => ({
      key: `r-${r.id}`,
      kind: "price" as const,
      title: `${money(r.price_ngn)} · ${r.supplier_products?.supplier_product_name ?? "Product"}`,
      meta: `price recorded · ${r.supplier_products?.supplier_sku ?? ""}`,
      at: r.observed_at,
    })),
  ]
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 6);

  return (
    <>
      {header}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border-subtle bg-white p-5">
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.tile}`}>
              <s.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 font-display text-[28px] font-extrabold leading-none text-ink-950">
              {s.value}
            </p>
            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Panel
          title="Mapping health"
          description="How your submitted SKUs line up with the Pluck catalogue."
        >
          {products.length === 0 ? (
            <EmptyState
              title="No catalogue rows yet"
              description="Add your first SKU from the Products page — procurement imports and reviews every row."
              icon={<Boxes className="h-5 w-5" />}
            />
          ) : (
            <ul className="space-y-3">
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="font-semibold text-ink-700">Mapped to catalogue</span>
                <span className="flex items-center gap-2">
                  <strong className="text-ink-950">{mapped}</strong>
                  <StatusBadge tone="green">mapped</StatusBadge>
                </span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="font-semibold text-ink-700">Awaiting review</span>
                <span className="flex items-center gap-2">
                  <strong className="text-ink-950">{pending}</strong>
                  <StatusBadge tone="gold">pending</StatusBadge>
                </span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="font-semibold text-ink-700">Rejected</span>
                <span className="flex items-center gap-2">
                  <strong className="text-ink-950">{rejected}</strong>
                  <StatusBadge tone="red">rejected</StatusBadge>
                </span>
              </li>
            </ul>
          )}
          <Link
            href="/admin/supplier/products"
            className="mt-4 inline-flex h-9 items-center rounded-full border border-ink-200 bg-white px-4 text-[12.5px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            Manage products
          </Link>
        </Panel>

        <Panel title="Recent price observations" description="Your latest submitted costs.">
          {recentPrices.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              No prices recorded yet — submit one from the{" "}
              <Link href="/admin/supplier/prices" className="font-semibold text-brand-700">
                Prices
              </Link>{" "}
              page.
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {recentPrices.slice(0, 5).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-semibold text-ink-900">
                      {row.supplier_products?.supplier_product_name ?? "Product"}
                    </p>
                    <p className="text-[11.5px] text-ink-500">
                      {row.supplier_products?.supplier_sku} · {formatWhen(row.observed_at)}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-ink-950">{money(row.price_ngn)}</span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/admin/supplier/prices"
            className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:underline"
          >
            Open price ledger <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Panel title="Recent activity" description="Latest changes across your portal.">
          {activity.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              Activity appears once you add products or record prices.
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {activity.map((item) => (
                <li key={item.key} className="flex items-start gap-3 py-3">
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      item.kind === "price"
                        ? "bg-brand-50 text-brand-700"
                        : "bg-gold-50 text-gold-700"
                    }`}
                  >
                    {item.kind === "price" ? (
                      <Tags className="h-4 w-4" />
                    ) : (
                      <Pencil className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13px] font-semibold text-ink-900">
                      {item.title}
                    </p>
                    <p className="text-[11.5px] text-ink-500">{item.meta}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11.5px] text-ink-400">
                    {formatWhen(item.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Price insights" description="Aggregates over your own observations.">
          {prices.length === 0 ? (
            <p className="text-[13px] text-ink-500">
              Insights appear once you record your first price.
            </p>
          ) : (
            <ul className="space-y-3">
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="flex items-center gap-2 font-semibold text-ink-700">
                  <TrendingUp aria-hidden className="h-4 w-4 text-ink-400" /> Average cost
                </span>
                <strong className="text-ink-950">{money(avg)}</strong>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="font-semibold text-ink-700">Range</span>
                <strong className="text-ink-950">
                  {money(min)} – {money(max)}
                </strong>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
                <span className="flex items-center gap-2 font-semibold text-ink-700">
                  <Percent aria-hidden className="h-4 w-4 text-ink-400" /> Price coverage
                </span>
                <strong className="text-ink-950">
                  {coveragePct}%{" "}
                  <span className="font-medium text-ink-500">
                    ({covered}/{products.length})
                  </span>
                </strong>
              </li>
            </ul>
          )}
        </Panel>
      </div>

      {(pending > 0 || rejected > 0) && (
        <p className="mt-6 flex items-start gap-2 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-[12.5px] leading-relaxed text-gold-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {rejected > 0 && `${rejected} row(s) were rejected — `}
          {pending > 0 && `${pending} row(s) are pending review. `}
          The procurement team reviews mappings before they go live on the storefront.
        </p>
      )}
    </>
  );
}
