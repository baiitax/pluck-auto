import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { AccessDenied } from "@/components/admin/data-states";
import { requireStaff } from "@/lib/admin/auth";

/**
 * Protected administration shell.
 *
 * Server-side, authoritative checks (identity → active staff → roles from
 * database) run before any dashboard content renders:
 *   - no session            → redirect to /admin/login
 *   - Supabase unconfigured → shell + page-level database warning (no fake data)
 *   - not staff / inactive  → 403 screen, no navigation or data exposed
 *   - staff                 → full shell with identity + role indicator
 *
 * Database/RLS enforcement (migration 0003) applies to every query the pages
 * make under this layout.
 */
export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const decision = await requireStaff();

  if (decision.ok) {
    const { staff } = decision;

    // Supplier-only logins get the supplier portal, never the admin shell.
    // (A user holding SUPPLIER plus an admin role keeps the admin view.)
    if (staff.roles.includes("SUPPLIER") && staff.roles.length === 1) {
      redirect("/admin/supplier");
    }

    return (
      <AdminShell
        identity={{
          fullName: staff.fullName,
          email: staff.email,
          roles: staff.roles,
        }}
      >
        {children}
      </AdminShell>
    );
  }

  if (decision.reason === "unauthenticated") {
    redirect("/admin/login");
  }

  if (decision.reason === "unconfigured") {
    // Pages render their own honest database warning and "Not configured"
    // states — the shell still loads so navigation remains orientable.
    return <AdminShell identity={null}>{children}</AdminShell>;
  }

  // forbidden — not staff, inactive, or a database error during lookup.
  const detail =
    decision.detail === "no_staff_role"
      ? "Your account is authenticated but has no staff role, so it cannot access the administration area. A SUPER_ADMIN must assign your role."
      : decision.detail === "inactive"
        ? "This staff account has been deactivated. Contact an administrator to restore access."
        : decision.detail || "You do not have access to the administration area.";
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-warm p-6">
      <AccessDenied detail={detail} />
    </div>
  );
}
