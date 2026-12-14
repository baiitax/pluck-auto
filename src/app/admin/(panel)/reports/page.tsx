import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  const access = await guardPage();
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Reports"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Intelligence" },
        { label: "Reports" },
      ]}
      description="Commercial and operational reporting for staff. Read-only aggregations over live tables with export."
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
        title="Reports"
        summary="Commercial and operational reporting for staff. Read-only aggregations over live tables with export."
        willInclude={[
          "Catalogue readiness report (publication, prices, images, fitments)",
          "Order volume and status reports (once the B2B order module exists)",
          "Supplier mapping coverage and lead-time reports",
          "Inventory valuation across locations",
          "CSV export with audit logging of exports",
        ]}
        permissionNote="Gate: reports.read (all roles). Numbers will be computed from real rows only — no estimated or fabricated analytics."
      />
    </>
  );
}
