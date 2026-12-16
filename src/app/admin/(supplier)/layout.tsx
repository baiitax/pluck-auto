import { redirect } from "next/navigation";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { SupplierShell } from "@/components/admin/supplier-shell";
import { getSupplierContext } from "@/lib/admin/supplier";

/**
 * Protected supplier portal shell (/admin/supplier/*).
 *
 * Same /admin/login gate as the administration panel, but a distinct shell:
 * suppliers get supplier navigation only — never the admin sidebar. Role and
 * activation are resolved server-side from the database on every request.
 */
export default async function SupplierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSupplierContext();

  if (ctx.kind === "unauthenticated") {
    redirect("/admin/login?next=/admin/supplier");
  }

  if (ctx.kind === "denied") {
    // Staff without the SUPPLIER role belong in the admin panel, not here.
    if (ctx.notSupplier) redirect("/admin");
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-warm p-6">
        <AccessDenied detail={ctx.detail} />
      </div>
    );
  }

  if (ctx.kind === "unconfigured") {
    // Pages render their own honest database warning; the shell still loads.
    return (
      <SupplierShell identity={null} supplierName={null}>
        <DatabaseWarning />
        {children}
      </SupplierShell>
    );
  }

  return (
    <SupplierShell
      identity={{ fullName: ctx.staff.fullName, email: ctx.staff.email }}
      supplierName={ctx.supplier?.name ?? null}
    >
      {children}
    </SupplierShell>
  );
}
