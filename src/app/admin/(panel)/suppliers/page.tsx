import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Suppliers" };

export default async function AdminSuppliersPage() {
  const access = await guardPage();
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
      description="Supplier identities, product mappings and availability observations. No live supplier API is connected — imports are manual register reviews."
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

  return (
    <>
      {header}
      <PendingModule
        title="Suppliers"
        summary="Supplier identities, product mappings and availability observations. No live supplier API is connected — imports are manual register reviews."
        willInclude={[
          "Supplier records with contact and integration status",
          "Supplier SKU → canonical product mapping review (pending / mapped / rejected)",
          "Supplier availability observations with lead-time estimates",
          "Supplier cost history — internal only, never exposed to buyers",
          "Import pipeline for supplier register files",
        ]}
        permissionNote="Gate: suppliers.read / suppliers.write (PROCUREMENT_MANAGER, ADMIN, SUPER_ADMIN). Supplier cost and raw payloads are staff-only in the database."
      />
    </>
  );
}
