import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Pricing" };

export default async function AdminPricingPage() {
  const access = await guardPage();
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
      description="Admin-controlled selling prices. Only authorised administrators may create, change, approve or publish prices; supplier cost stays in a separate internal ledger."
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
        title="Pricing"
        summary="Admin-controlled selling prices. Only authorised administrators may create, change, approve or publish prices; supplier cost stays in a separate internal ledger."
        willInclude={[
          "Selling-price editor with NGN formatting and validation",
          "Approval workflow recording who approved each change",
          "Price history per product with before/after states",
          "Separate supplier cost view (never visible to buyers)",
          "Publish / unpublish price visibility controls",
        ]}
        permissionNote="Gate: pricing.read / pricing.approve (SUPER_ADMIN, ADMIN approve; FINANCE_VIEWER, AUDITOR read-only). No client write path to prices exists in Phase 02A."
      />
    </>
  );
}
