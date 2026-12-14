import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Staff" };

export default async function AdminStaffPage() {
  const access = await guardPage();
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Staff"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Administration" },
        { label: "Staff" },
      ]}
      description="Staff accounts, role assignments and activation. Provisioning is a trusted server-side operation — there is no self-service registration or self-escalation path."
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
        title="Staff"
        summary="Staff accounts, role assignments and activation. Provisioning is a trusted server-side operation — there is no self-service registration or self-escalation path."
        willInclude={[
          "Staff directory with roles and active status",
          "Role assignment workflow (staff.manage holders only)",
          "Mandatory re-authentication for SUPER_ADMIN changes",
          "Deactivation with immediate session invalidation",
          "Every assignment written to the append-only audit trail",
        ]}
        permissionNote="Gate: staff.read / staff.manage (SUPER_ADMIN only for manage). The first SUPER_ADMIN is assigned via the documented bootstrap procedure, never through a public endpoint."
      />
    </>
  );
}
