import type { Metadata } from "next";
import { Truck } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import {
  MappingDecisionForm,
  type ProductOption,
} from "@/components/admin/mapping-decision-form";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Suppliers" };

const MAX_ROWS = 300;

type SupplierRow = {
  id: string;
  slug: string;
  name: string;
  note: string;
  updated_at: string;
};

type MappingRow = {
  id: string;
  supplier_id: string;
  supplier_sku: string;
  supplier_product_name: string;
  supplier_part_number: string | null;
  canonical_product_id: string | null;
  review_status: "pending" | "mapped" | "rejected";
  updated_at: string;
};

type ProductLite = {
  id: string;
  name: string;
  slug: string;
  source_supplier_id: string | null;
  publication_status: string;
};

type PriceRow = { id: string; supplier_product_id: string };

const MAPPING_TONE: Record<MappingRow["review_status"], "green" | "gold" | "red"> = {
  mapped: "green",
  pending: "gold",
  rejected: "red",
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Supplier records & SKU mapping review (admin portal build-out, Batch 1).
 *
 * Reads run under the staff session (suppliers.read / supplier read
 * policies from 0003). Mapping decisions are server actions gated by
 * suppliers.write; the supplier_products_update policy from migration 0008
 * enforces the same permission in the database. No live supplier API is
 * connected — imports are manual register reviews.
 */
export default async function AdminSuppliersPage() {
  const access = await guardPage("suppliers.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Suppliers"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Operations" },
        { label: "Suppliers" },
      ]}
      description="Supplier identities, SKU mapping review and price observations. Supplier availability is never combined with Pluck-owned inventory, and supplier cost data stays staff-only."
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

  const canWrite = access.kind === "ready" && access.staff.permissions.includes("suppliers.write");

  try {
    const [suppliersRes, mappingsRes, productsRes, pricesRes] = await Promise.all([
      supabase
        .from("suppliers")
        .select("id, slug, name, note, updated_at")
        .order("name")
        .limit(100),
      supabase
        .from("supplier_products")
        .select(
          "id, supplier_id, supplier_sku, supplier_product_name, supplier_part_number, canonical_product_id, review_status, updated_at",
        )
        .order("supplier_sku")
        .limit(MAX_ROWS),
      supabase
        .from("products")
        .select("id, name, slug, source_supplier_id, publication_status")
        .order("name")
        .limit(500),
      supabase.from("supplier_price_history").select("id, supplier_product_id").limit(1000),
    ]);

    const firstError =
      suppliersRes.error ?? mappingsRes.error ?? productsRes.error ?? pricesRes.error;
    if (firstError) {
      return (
        <>
          {header}
          <ErrorState message={firstError.message} onRetryHref="/admin/suppliers" />
        </>
      );
    }

    const suppliers = (suppliersRes.data ?? []) as unknown as SupplierRow[];
    const mappings = (mappingsRes.data ?? []) as unknown as MappingRow[];
    const products = (productsRes.data ?? []) as unknown as ProductLite[];
    const prices = (pricesRes.data ?? []) as unknown as PriceRow[];

    const productById = new Map(products.map((p) => [p.id, p]));
    const mappingIdsBySupplier = new Map<string, Set<string>>();
    for (const m of mappings) {
      if (!mappingIdsBySupplier.has(m.supplier_id)) mappingIdsBySupplier.set(m.supplier_id, new Set());
      mappingIdsBySupplier.get(m.supplier_id)!.add(m.id);
    }
    const priceCountByMapping = new Map<string, number>();
    for (const p of prices) {
      priceCountByMapping.set(
        p.supplier_product_id,
        (priceCountByMapping.get(p.supplier_product_id) ?? 0) + 1,
      );
    }

    const picker: ProductOption[] = products.map((p) => ({ id: p.id, name: p.name }));

    const pendingCount = mappings.filter((m) => m.review_status === "pending").length;

    return (
      <>
        {header}

        <Panel
          title="Suppliers"
          description={`${suppliers.length} supplier record(s) · manual register import — no live supplier API connected.`}
        >
          {suppliers.length === 0 ? (
            <EmptyState
              title="No suppliers yet"
              description="Supplier records appear as soon as the catalogue is sourced."
              icon={<Truck className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Supplier</th>
                    <th className="pb-3 pr-4 font-bold">Note</th>
                    <th className="pb-3 pr-4 text-right font-bold">Products</th>
                    <th className="pb-3 pr-4 font-bold">Mappings</th>
                    <th className="pb-3 pr-4 text-right font-bold">Price obs.</th>
                    <th className="pb-3 font-bold">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((s) => {
                    const referencing = products.filter((p) => p.source_supplier_id === s.id).length;
                    const ids = mappingIdsBySupplier.get(s.id) ?? new Set<string>();
                    const own = mappings.filter((m) => m.supplier_id === s.id);
                    const mapped = own.filter((m) => m.review_status === "mapped").length;
                    const pending = own.filter((m) => m.review_status === "pending").length;
                    const rejected = own.filter((m) => m.review_status === "rejected").length;
                    let priceObs = 0;
                    for (const id of ids) priceObs += priceCountByMapping.get(id) ?? 0;
                    return (
                      <tr key={s.id} className="border-b border-border-subtle last:border-0 align-top">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-ink-900">{s.name}</p>
                          <p className="font-mono text-[11.5px] text-ink-500">{s.slug}</p>
                        </td>
                        <td className="max-w-[320px] py-3.5 pr-4 text-[12.5px] leading-relaxed text-ink-600">
                          {s.note || "—"}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-semibold text-ink-900">
                          {referencing}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="text-[12.5px] text-ink-600">
                            <span className="font-semibold text-emerald-700">{mapped}</span> mapped
                            · <span className="font-semibold text-gold-700">{pending}</span> pending
                            {rejected > 0 && (
                              <>
                                {" "}
                                · <span className="font-semibold text-red-600">{rejected}</span>{" "}
                                rejected
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-right text-ink-600">{priceObs}</td>
                        <td className="whitespace-nowrap py-3.5 text-[12.5px] text-ink-500">
                          {formatWhen(s.updated_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Supplier SKU mappings"
          description={`${mappings.length} supplier SKU record(s) · ${pendingCount} awaiting review. Link each supplier SKU to its canonical Pluck product — mapping keeps supplier identities separate from the canonical catalogue.`}
        >
          {!canWrite && (
            <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] font-medium text-amber-800">
              Read-only view — reviewing mappings requires the suppliers.write permission.
            </p>
          )}
          {mappings.length === 0 ? (
            <EmptyState
              title="No supplier SKUs imported"
              description="Supplier register imports land here for mapping review."
              icon={<Truck className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1020px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Supplier</th>
                    <th className="pb-3 pr-4 font-bold">Supplier SKU</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 pr-4 font-bold">Canonical product</th>
                    <th className="pb-3 font-bold">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((m) => {
                    const supplier = suppliers.find((s) => s.id === m.supplier_id);
                    const canonical = m.canonical_product_id
                      ? productById.get(m.canonical_product_id)
                      : undefined;
                    return (
                      <tr key={m.id} className="border-b border-border-subtle last:border-0 align-top">
                        <td className="py-3.5 pr-4 text-[12.5px] text-ink-600">
                          {supplier?.name ?? "—"}
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-ink-900">{m.supplier_sku}</p>
                          <p className="max-w-[300px] truncate text-[12px] text-ink-500">
                            {m.supplier_product_name}
                            {m.supplier_part_number ? ` · ${m.supplier_part_number}` : ""}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge tone={MAPPING_TONE[m.review_status]}>
                            {m.review_status}
                          </StatusBadge>
                        </td>
                        <td className="py-3.5 pr-4 text-[12.5px] text-ink-700">
                          {canonical ? (
                            <>
                              {canonical.name}
                              <span
                                className={`ml-1.5 text-[11px] font-semibold ${
                                  canonical.publication_status === "published"
                                    ? "text-emerald-600"
                                    : "text-gold-700"
                                }`}
                              >
                                {canonical.publication_status.replace(/_/g, " ")}
                              </span>
                            </>
                          ) : (
                            <span className="text-ink-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5">
                          {m.review_status === "pending" && canWrite ? (
                            <MappingDecisionForm mappingId={m.id} products={picker} />
                          ) : m.review_status === "pending" ? (
                            <span className="text-[12px] text-ink-400">Awaiting suppliers.write</span>
                          ) : (
                            <span className="text-[12px] text-ink-400">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load supplier records." onRetryHref="/admin/suppliers" />
      </>
    );
  }
}
