import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { PendingModule } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";

export const metadata: Metadata = { title: "Buyers" };

export default async function AdminBuyersPage() {
  const access = await guardPage();
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Buyers"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Operations" },
        { label: "Buyers" },
      ]}
      description="Verified-buyer accounts and business verification applications. B2B buyers must register a business account and pass verification before submitting commercial orders."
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
        title="Buyers"
        summary="Verified-buyer accounts and business verification applications. B2B buyers must register a business account and pass verification before submitting commercial orders."
        willInclude={[
          "Buyer organisation profiles and contact records",
          "Business verification application queue (submit / approve / reject)",
          "Verification status badges on every buyer account",
          "Restriction of commercial ordering to verified organisations",
          "Buyer-scoped order history and document uploads",
        ]}
        permissionNote="Gate: buyers.read / buyers.verify (BUYER_MANAGER, ADMIN, SUPER_ADMIN). Unverified buyers will be blocked from commercial orders at the application and database layers."
      />
    </>
  );
}
