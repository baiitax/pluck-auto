import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Inventory" };

export default async function AdminInventoryPage() {
  const access = await guardPage();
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
      description="Pluck-owned physical stock only. Supplier-backed availability lives with suppliers and is never merged into these quantities — the hybrid inventory model is a locked decision."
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
        title="Inventory"
        summary="Pluck-owned physical stock only. Supplier-backed availability lives with suppliers and is never merged into these quantities — the hybrid inventory model is a locked decision."
        willInclude={[
          "Warehouse and location records with per-location balances",
          "Received stock, available, reserved and quarantined quantities",
          "Stock adjustments with reason codes and audit entries",
          "Transfers between locations",
          "Low-stock and quarantine alert rules",
        ]}
        permissionNote="Gate: inventory.read / inventory.write (INVENTORY_MANAGER, FULFILMENT_MANAGER, ADMIN, SUPER_ADMIN). Stock rows are already staff-only at the database layer."
      />
    </>
  );
}
