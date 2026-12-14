import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  const access = await guardPage();
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Orders"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Operations" },
        { label: "Orders" },
      ]}
      description="B2B order management workflow. Phase 02A creates no order state transitions: new records can only exist in pre-confirmation statuses, and payment processing is not enabled."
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
        title="Orders"
        summary="B2B order management workflow. Phase 02A creates no order state transitions: new records can only exist in pre-confirmation statuses, and payment processing is not enabled."
        willInclude={[
          "Order queue with status filters (pending confirmation, awaiting availability)",
          "Confirmation workflow moving orders to confirmed — service-role only",
          "Line-item review with price verification status",
          "Fulfilment status updates (packed, shipped, delivered)",
          "No payment capture — bank transfer / confirm-first flows only",
        ]}
        permissionNote="Gate: orders.read / orders.write (ORDER_MANAGER, FULFILMENT_MANAGER, ADMIN, SUPER_ADMIN). Database RLS already prevents clients from creating orders in commercial states."
      />
    </>
  );
}
