import Link from "next/link";
import type { Metadata } from "next";
import { PackageSearch, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";
import type { Permission } from "@/lib/admin/permissions";

export const metadata: Metadata = { title: "Products" };

const PER_PAGE = 20;

type ProductListRow = {
  id: string;
  slug: string;
  name: string;
  part_number: string | null;
  supplier_name: string;
  publication_status: string;
  price_status: string;
  price_ngn: number | null;
  image_permission_status: string;
  source_supplier_id: string | null;
  created_at: string;
};

type IdentifierLite = { product_id: string; type: string; value: string; verified: boolean };
type FitmentLite = { product_id: string; verification: string };
type SupplierProductLite = {
  canonical_product_id: string | null;
  review_status: string;
  supplier_id: string;
};
type InventoryLite = {
  product_id: string;
  status: string;
  quantity: number | null;
};
type SupplierLite = { id: string; name: string };

const PUBLICATION_TONE: Record<string, "green" | "gold" | "neutral"> = {
  published: "green",
  awaiting_verification: "gold",
  draft: "neutral",
};

const PRICE_TONE: Record<string, "green" | "gold" | "neutral" | "red"> = {
  verified: "green",
  unverified: "gold",
  unavailable: "neutral",
};

const IMAGE_TONE: Record<string, "green" | "gold" | "neutral" | "red"> = {
  cleared: "green",
  licensed: "green",
  placeholder: "gold",
  pending: "neutral",
};

function labelize(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildQuery(params: Record<string, string | string[] | undefined>) {
  const pick = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const page = Math.max(1, Number.parseInt(pick("page") ?? "1", 10) || 1);
  const status = pick("status") ?? "";
  const q = (pick("q") ?? "").trim();
  return { page, status, q };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await guardPage("products.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const params = await searchParams;
  const { page, status, q } = buildQuery(params);

  if (access.kind === "unconfigured") {
    return (
      <>
        <PageHeader
          title="Catalogue overview"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Catalogue" },
            { label: "Products" },
          ]}
          description="Read-only administrative view of canonical Pluck products, separated from supplier identities, physical inventory and supplier availability."
        />
        <DatabaseWarning />
      </>
    );
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return (
      <>
        <PageHeader
          title="Catalogue overview"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Catalogue" },
            { label: "Products" },
          ]}
          description="Read-only administrative product overview."
        />
        <DatabaseWarning />
      </>
    );
  }

  try {
    let query = supabase
      .from("products")
      .select(
        "id, slug, name, part_number, supplier_name, publication_status, price_status, price_ngn, image_permission_status, source_supplier_id, created_at",
        { count: "exact" },
      );

    if (status) query = query.eq("publication_status", status);
    if (q) {
      query = query.or(`name.ilike.%${q}%,part_number.ilike.%${q}%,slug.ilike.%${q}%`);
    }

    const from = (page - 1) * PER_PAGE;
    const [productsRes, identifiersRes, fitmentsRes, supplierProductsRes, suppliersRes, inventoryRes] =
      await Promise.all([
        query.order("created_at", { ascending: false }).range(from, from + PER_PAGE - 1),
        supabase.from("product_identifiers").select("product_id, type, value, verified"),
        supabase.from("product_fitments").select("product_id, verification"),
        supabase
          .from("supplier_products")
          .select("canonical_product_id, review_status, supplier_id"),
        supabase.from("suppliers").select("id, name"),
        access.staff.permissions.includes("inventory.read")
          ? supabase.from("inventory_balances").select("product_id, status, quantity")
          : Promise.resolve({ data: null, error: null, count: null }),
      ]);

    const firstError =
      productsRes.error ??
      identifiersRes.error ??
      fitmentsRes.error ??
      supplierProductsRes.error ??
      suppliersRes.error ??
      inventoryRes.error;

    if (firstError) {
      return (
        <>
          <PageHeader
            title="Catalogue overview"
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Catalogue" },
              { label: "Products" },
            ]}
            description="Read-only administrative product overview."
          />
          <ErrorState message={firstError.message} onRetryHref="/admin/products" />
        </>
      );
    }

    const rows = (productsRes.data ?? []) as unknown as ProductListRow[];
    const total = productsRes.count ?? rows.length;
    const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

    const identifiers = (identifiersRes.data ?? []) as IdentifierLite[];
    const fitments = (fitmentsRes.data ?? []) as FitmentLite[];
    const supplierProducts = (supplierProductsRes.data ?? []) as SupplierProductLite[];
    const suppliers = (suppliersRes.data ?? []) as SupplierLite[];
    const inventory = (inventoryRes.data ?? []) as InventoryLite[] | null;
    const inventoryAccessible = inventory !== null;

    const supplierName = new Map(suppliers.map((s) => [s.id, s.name]));
    const identifiersByProduct = new Map<string, IdentifierLite[]>();
    for (const i of identifiers) {
      (identifiersByProduct.get(i.product_id) ?? identifiersByProduct.set(i.product_id, []).get(i.product_id)!).push(i);
    }
    const fitmentsByProduct = new Map<string, FitmentLite[]>();
    for (const f of fitments) {
      (fitmentsByProduct.get(f.product_id) ?? fitmentsByProduct.set(f.product_id, []).get(f.product_id)!).push(f);
    }
    const supplierSourcingByProduct = new Map<string, SupplierProductLite[]>();
    for (const sp of supplierProducts) {
      if (!sp.canonical_product_id) continue;
      (
        supplierSourcingByProduct.get(sp.canonical_product_id) ??
        supplierSourcingByProduct.set(sp.canonical_product_id, []).get(sp.canonical_product_id)!
      ).push(sp);
    }
    const inventoryByProduct = new Map<string, InventoryLite>();
    for (const inv of inventory ?? []) inventoryByProduct.set(inv.product_id, inv);

    const pageHref = (nextPage: number, nextStatus: string, nextQ: string) => {
      const sp = new URLSearchParams();
      if (nextStatus) sp.set("status", nextStatus);
      if (nextQ) sp.set("q", nextQ);
      if (nextPage > 1) sp.set("page", String(nextPage));
      const s = sp.toString();
      return s ? `/admin/products?${s}` : "/admin/products";
    };

    return (
      <>
        <PageHeader
          title="Catalogue overview"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Catalogue" },
            { label: "Products" },
          ]}
          description="Read-only view separating the canonical Pluck product from supplier identity, physical inventory and supplier availability. Editing and inventory movements arrive in later phases."
          actions={
            <span className="text-[12.5px] font-semibold text-ink-500">
              {total} record{total === 1 ? "" : "s"}
            </span>
          }
        />

        <Panel
          title="Canonical products"
          description="Physical stock is Pluck-owned inventory; supplier sourcing is supplier-backed availability — the two are never combined."
        >
          {/* Server-side filter form (GET) */}
          <form
            method="get"
            action="/admin/products"
            className="mb-5 flex flex-wrap items-end gap-3"
          >
            <div className="min-w-[220px] flex-1">
              <label
                htmlFor="product-search"
                className="mb-1.5 block text-[12px] font-bold text-ink-600"
              >
                Search name, part number or slug
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                <input
                  id="product-search"
                  name="q"
                  defaultValue={q}
                  placeholder="e.g. 1004011GD030"
                  className="w-full rounded-lg border border-ink-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="product-status"
                className="mb-1.5 block text-[12px] font-bold text-ink-600"
              >
                Publication status
              </label>
              <select
                id="product-status"
                name="status"
                defaultValue={status}
                className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
              >
                <option value="">All statuses</option>
                <option value="published">Published</option>
                <option value="awaiting_verification">Awaiting verification</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              Apply
            </button>
            {(q || status) && (
              <Link
                href="/admin/products"
                className="rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-sm font-bold text-ink-600 transition hover:bg-ink-50"
              >
                Clear
              </Link>
            )}
          </form>

          {rows.length === 0 ? (
            <EmptyState
              title="No products match these filters"
              description="Adjust the search or status filter. Catalogue rows appear here once they exist in the database."
              icon={<PackageSearch className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Product</th>
                    <th className="pb-3 pr-4 font-bold">SKU / Part no.</th>
                    <th className="pb-3 pr-4 font-bold">Supplier</th>
                    <th className="pb-3 pr-4 font-bold">Publication</th>
                    <th className="pb-3 pr-4 font-bold">Pricing</th>
                    <th className="pb-3 pr-4 font-bold">Physical stock</th>
                    <th className="pb-3 pr-4 font-bold">Supplier sourcing</th>
                    <th className="pb-3 pr-4 font-bold">Fitment</th>
                    <th className="pb-3 font-bold">Images</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((product) => {
                    const ids = identifiersByProduct.get(product.id) ?? [];
                    const supplierSku = ids.find((i) => i.type === "supplier_sku");
                    const unverifiedIds = ids.filter((i) => !i.verified).length;
                    const fits = fitmentsByProduct.get(product.id) ?? [];
                    const fitVerified = fits.filter((f) => f.verification === "verified").length;
                    const fitApprox = fits.filter((f) => f.verification === "approximate").length;
                    const fitUnverified = fits.filter((f) => f.verification === "unverified").length;
                    const sourcing = supplierSourcingByProduct.get(product.id) ?? [];
                    const inv = inventoryByProduct.get(product.id);
                    const sourceSupplier = product.source_supplier_id
                      ? supplierName.get(product.source_supplier_id) ?? "Linked supplier"
                      : null;

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-border-subtle last:border-0 align-top"
                      >
                        <td className="py-3.5 pr-4">
                          <Link
                            href={`/product/${product.slug}`}
                            className="font-bold text-ink-900 hover:text-brand-700 hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11.5px] text-ink-400">
                            {product.slug}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-mono text-[12px] font-semibold text-ink-700">
                            {product.part_number ?? "—"}
                          </p>
                          {supplierSku && (
                            <p className="mt-0.5 font-mono text-[11px] text-ink-400">
                              SKU: {supplierSku.value}
                            </p>
                          )}
                          {unverifiedIds > 0 && (
                            <p className="mt-0.5 text-[11px] font-semibold text-gold-700">
                              {unverifiedIds} unverified ID{unverifiedIds > 1 ? "s" : ""}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-ink-600">
                          <p className="font-semibold">{product.supplier_name}</p>
                          {sourceSupplier && sourceSupplier !== product.supplier_name && (
                            <p className="text-[11.5px] text-ink-400">
                              source: {sourceSupplier}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge tone={PUBLICATION_TONE[product.publication_status] ?? "neutral"}>
                            {labelize(product.publication_status)}
                          </StatusBadge>
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge tone={PRICE_TONE[product.price_status] ?? "neutral"}>
                            {labelize(product.price_status)}
                          </StatusBadge>
                          {product.price_ngn != null && product.price_status === "verified" && (
                            <p className="mt-1 font-semibold text-ink-700">
                              ₦{Number(product.price_ngn).toLocaleString("en-NG")}
                            </p>
                          )}
                          {product.price_status !== "verified" && (
                            <p className="mt-1 text-[11px] text-ink-400">Admin approval required</p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          {!inventoryAccessible ? (
                            <span className="text-[12px] text-ink-400">
                              Restricted (inventory.read)
                            </span>
                          ) : inv ? (
                            <>
                              <StatusBadge
                                tone={
                                  inv.status === "in_stock"
                                    ? "green"
                                    : inv.status === "low_stock"
                                      ? "gold"
                                      : inv.status === "out_of_stock"
                                        ? "red"
                                        : "neutral"
                                }
                              >
                                {labelize(inv.status)}
                              </StatusBadge>
                              {inv.quantity != null && (
                                <p className="mt-1 font-semibold text-ink-700">
                                  {inv.quantity} unit{inv.quantity === 1 ? "" : "s"}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="text-[12px] text-ink-400">No stock records</span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          {sourcing.length > 0 ? (
                            sourcing.map((sp) => (
                              <StatusBadge
                                key={`${sp.supplier_id}-${sp.review_status}`}
                                tone={sp.review_status === "mapped" ? "green" : sp.review_status === "pending" ? "gold" : "red"}
                              >
                                {supplierName.get(sp.supplier_id) ?? "Supplier"}:{" "}
                                {labelize(sp.review_status)}
                              </StatusBadge>
                            ))
                          ) : sourceSupplier ? (
                            <span className="text-[12px] text-ink-500">
                              Source linked · no supplier SKU mapped
                            </span>
                          ) : (
                            <span className="text-[12px] text-ink-400">Unmapped</span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          {fits.length === 0 ? (
                            <span className="text-[12px] text-ink-400">No fitments</span>
                          ) : (
                            <span className="text-[11.5px] font-semibold text-ink-600">
                              {fitVerified} verified · {fitApprox} approx · {fitUnverified} unverified
                            </span>
                          )}
                        </td>
                        <td className="py-3.5">
                          <StatusBadge
                            tone={IMAGE_TONE[product.image_permission_status] ?? "neutral"}
                          >
                            {labelize(product.image_permission_status)}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Product pages"
              className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4"
            >
              <Link
                href={pageHref(Math.max(1, page - 1), status, q)}
                aria-disabled={page <= 1}
                className={`rounded-lg border px-3.5 py-2 text-[13px] font-bold ${
                  page <= 1
                    ? "pointer-events-none border-ink-100 text-ink-300"
                    : "border-ink-200 text-ink-700 hover:bg-ink-50"
                }`}
              >
                Previous
              </Link>
              <span className="text-[13px] text-ink-500">
                Page {page} of {totalPages} · {total} total
              </span>
              <Link
                href={pageHref(Math.min(totalPages, page + 1), status, q)}
                aria-disabled={page >= totalPages}
                className={`rounded-lg border px-3.5 py-2 text-[13px] font-bold ${
                  page >= totalPages
                    ? "pointer-events-none border-ink-100 text-ink-300"
                    : "border-ink-200 text-ink-700 hover:bg-ink-50"
                }`}
              >
                Next
              </Link>
            </nav>
          )}
        </Panel>

        <p className="mt-4 text-[12.5px] text-ink-400">
          Permission set:{" "}
          {(access.staff.permissions as Permission[])
            .filter((p) => p.startsWith("products") || p.startsWith("pricing"))
            .join(" · ") || "products.read"}
        </p>
      </>
    );
  } catch (err) {
    return (
      <>
        <PageHeader
          title="Catalogue overview"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Catalogue" },
            { label: "Products" },
          ]}
          description="Read-only administrative product overview."
        />
        <ErrorState
          message={err instanceof Error ? err.message : "Query failed."}
          onRetryHref="/admin/products"
        />
      </>
    );
  }
}
