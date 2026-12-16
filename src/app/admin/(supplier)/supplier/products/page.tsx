import type { Metadata } from "next";
import { Boxes } from "lucide-react";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { PageHeader } from "@/components/admin/page-header";
import {
  ProductCatalogue,
  type CatalogueOption,
  type ProductCatalogueRow,
} from "@/components/admin/product-catalogue";
import { createAdminServerClient } from "@/lib/admin/auth";
import { getSupplierContext } from "@/lib/admin/supplier";

export const metadata: Metadata = { title: "My products" };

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

  const [productsRes, catalogueRes] = await Promise.all([
    supabase
      .from("supplier_products")
      .select(
        "id, supplier_sku, supplier_product_name, supplier_part_number, review_status, updated_at, canonical_product_id, products(name, part_number)",
      )
      .eq("supplier_id", ctx.supplier.id)
      .order("review_status", { ascending: true })
      .order("updated_at", { ascending: false })
      .limit(500),
    supabase
      .from("products")
      .select("id, name, part_number")
      .neq("publication_status", "draft")
      .order("name")
      .limit(500),
  ]);

  if (productsRes.error || catalogueRes.error) {
    return (
      <>
        {header}
        <ErrorState
          message={productsRes.error?.message ?? catalogueRes.error?.message ?? "Query failed."}
          onRetryHref="/admin/supplier/products"
        />
      </>
    );
  }

  const rows = (productsRes.data ?? []) as unknown as ProductCatalogueRow[];
  const catalogue = (catalogueRes.data ?? []) as unknown as CatalogueOption[];

  return (
    <>
      {header}
      <ProductCatalogue rows={rows} supplierName={ctx.supplier.name} catalogue={catalogue} />
    </>
  );
}
