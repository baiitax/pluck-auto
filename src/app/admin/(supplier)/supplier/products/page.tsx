import type { Metadata } from "next";
import { Boxes } from "lucide-react";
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

export const metadata: Metadata = { title: "My products" };

type Row = {
  id: string;
  supplier_sku: string;
  supplier_product_name: string;
  supplier_part_number: string | null;
  review_status: string;
  updated_at: string;
  products: { name: string; part_number: string | null } | null;
};

const statusTone: Record<string, "green" | "gold" | "red"> = {
  mapped: "green",
  pending: "gold",
  rejected: "red",
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}

/** Supplier catalogue rows — scoped to the linked supplier (0010 RLS). */
export default async function SupplierProductsPage() {
  const ctx = await getSupplierContext();

  if (ctx.kind === "unauthenticated") {
    return <AccessDenied detail="Your session expired — sign in again." />;
  }
  if (ctx.kind === "denied") return <AccessDenied detail={ctx.detail} />;
  if (ctx.kind === "unconfigured") return <DatabaseWarning />;

  const header = (
    <PageHeader
      title="My products"
      breadcrumbs={[{ label: "Supplier portal" }, { label: "Products" }]}
      description="Every SKU your supplier account has submitted, its review status, and the Pluck catalogue product it maps to."
    />
  );

  if (!ctx.supplier) {
    return (
      <>
        {header}
        <EmptyState
          title="No supplier linked"
          description="This login has no supplier record attached yet."
          icon={<Boxes className="h-6 w-6" />}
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
    .from("supplier_products")
    .select(
      "id, supplier_sku, supplier_product_name, supplier_part_number, review_status, updated_at, products(name, part_number)",
    )
    .eq("supplier_id", ctx.supplier.id)
    .order("review_status", { ascending: true })
    .order("updated_at", { ascending: false })
    .limit(500);

  if (error) {
    return (
      <>
        {header}
        <ErrorState message={error.message} onRetryHref="/admin/supplier/products" />
      </>
    );
  }

  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      {header}
      <Panel
        title={`${ctx.supplier.name} catalogue`}
        description={`${rows.length} row(s). Statuses are set by the procurement team during mapping review.`}
      >
        {rows.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Your supplier SKUs will appear here once the procurement team imports them."
            icon={<Boxes className="h-6 w-6" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-3 pr-4 font-bold">Your SKU</th>
                  <th className="pb-3 pr-4 font-bold">Product name</th>
                  <th className="pb-3 pr-4 font-bold">Part no.</th>
                  <th className="pb-3 pr-4 font-bold">Maps to (Pluck)</th>
                  <th className="pb-3 pr-4 font-bold">Status</th>
                  <th className="pb-3 font-bold">Updated</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-border-subtle last:border-0">
                    <td className="py-3 pr-4 font-mono text-[12.5px] font-bold text-ink-900">
                      {row.supplier_sku}
                    </td>
                    <td className="py-3 pr-4 font-medium text-ink-900">
                      {row.supplier_product_name}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink-600">
                      {row.supplier_part_number ?? "—"}
                    </td>
                    <td className="py-3 pr-4 text-ink-700">
                      {row.products ? (
                        <>
                          <span className="font-semibold">{row.products.name}</span>
                          {row.products.part_number && (
                            <span className="ml-1.5 font-mono text-[11.5px] text-ink-500">
                              {row.products.part_number}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-ink-400">not mapped</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={statusTone[row.review_status] ?? "neutral"}>
                        {row.review_status}
                      </StatusBadge>
                    </td>
                    <td className="whitespace-nowrap py-3 text-ink-500">
                      {formatWhen(row.updated_at)}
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
