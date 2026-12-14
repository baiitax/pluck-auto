import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const access = await guardPage();
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Settings"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Administration" },
        { label: "Settings" },
      ]}
      description="Platform configuration: contact channels, WhatsApp support number, feature flags and notification recipients."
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
        title="Settings"
        summary="Platform configuration: contact channels, WhatsApp support number, feature flags and notification recipients."
        willInclude={[
          "Support channel configuration (WhatsApp number, support email)",
          "Feature flags for payment enablement (stays off until real keys)",
          "Notification recipients for order and verification events",
          "Session and audit retention policies",
          "Danger-zone operations with SUPER_ADMIN re-authentication",
        ]}
        permissionNote="Gate: admin.settings (SUPER_ADMIN, ADMIN). Configuration changes are audited with before/after states."
      />
    </>
  );
}
