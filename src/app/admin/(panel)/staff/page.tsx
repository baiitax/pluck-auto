import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";
import { SupplierLoginForm } from "@/components/admin/supplier-login-form";
import { StaffActiveToggle } from "@/components/admin/staff-active-toggle";

export const metadata: Metadata = { title: "Staff" };

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  staff_role_assignments: { staff_roles: { name: string } | null }[] | null;
  suppliers: { name: string } | null;
};

type SupplierOption = { id: string; name: string };

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

/**
 * Staff roster + supplier-login provisioning (staff.manage module).
 *
 * Reads run under the staff session (staff.read). The provisioning form and
 * activation toggles render only for staff.manage holders and call server
 * actions that re-check the permission server-side; the actual auth-user
 * creation happens inside the self-guarded admin_provision_supplier()
 * function (migration 0010) — no service-role key enters the application.
 */
export default async function AdminStaffPage() {
  const access = await guardPage("staff.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const canManage = access.kind === "ready" && access.staff.permissions.includes("staff.manage");

  const header = (
    <PageHeader
      title="Staff"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Administration" },
        { label: "Staff" },
      ]}
      description="Administration roster with role assignments. Roles are resolved from the database on every request — permissions are never read from the client."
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

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return (
      <>
        {header}
        <DatabaseWarning />
      </>
    );
  }

  try {
    const [{ data, error }, suppliersRes] = await Promise.all([
      supabase
        .from("staff_profiles")
        .select(
          // Explicit FK hint: staff_role_assignments references staff_profiles
          // twice (staff_profile_id + assigned_by), so PostgREST refuses an
          // unqualified embed with "more than one relationship".
          "id, full_name, email, phone, is_active, created_at, suppliers:supplier_id(name), staff_role_assignments!staff_role_assignments_staff_profile_id_fkey(staff_roles(name))",
        )
        .order("full_name"),
      supabase.from("suppliers").select("id, name").order("name"),
    ]);
    const supplierOptions =
      ((suppliersRes.data ?? []) as unknown as SupplierOption[] | null) ?? [];

    if (error) {
      return (
        <>
          {header}
          <ErrorState message={error.message} onRetryHref="/admin/staff" />
        </>
      );
    }

    const rows = ((data ?? []) as unknown as StaffRow[]).map((row) => ({
      ...row,
      supplierName: row.suppliers?.name ?? null,
      roles: (row.staff_role_assignments ?? [])
        .map((a) => a.staff_roles?.name)
        .filter((n): n is string => Boolean(n))
        .sort(),
    }));

    const activeCount = rows.filter((r) => r.is_active).length;

    return (
      <>
        {header}
        {canManage && (
          <Panel
            title="Create supplier login"
            description="Provisions the auth user, staff profile and SUPPLIER role in one step, linked to a supplier record. The supplier signs in at /admin/login and lands in the supplier portal."
          >
            <SupplierLoginForm suppliers={supplierOptions} />
          </Panel>
        )}
        <Panel
          className={canManage ? "mt-6" : ""}
          title="Administration roster"
          description={`${rows.length} staff member(s) · ${activeCount} active. Supplier logins can be deactivated here — deactivation blocks both the admin panel and the supplier portal immediately.`}
        >
          {rows.length === 0 ? (
            <EmptyState
              title="No staff profiles"
              description="Staff accounts are provisioned through the SUPER_ADMIN bootstrap — never through a public registration form."
              icon={<Users className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Staff member</th>
                    <th className="pb-3 pr-4 font-bold">Contact</th>
                    <th className="pb-3 pr-4 font-bold">Supplier</th>
                    <th className="pb-3 pr-4 font-bold">Roles</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 font-bold">Provisioned</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-border-subtle last:border-0 align-top">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink-900">{row.full_name}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="text-[12.5px] text-ink-700">{row.email}</p>
                        {row.phone && <p className="text-[12px] text-ink-500">{row.phone}</p>}
                      </td>
                      <td className="py-3.5 pr-4">
                        {row.supplierName ? (
                          <span className="text-[12.5px] font-semibold text-ink-800">
                            {row.supplierName}
                          </span>
                        ) : (
                          <span className="text-[12px] text-ink-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        {row.roles.length === 0 ? (
                          <span className="text-[12px] text-ink-400">No role assigned</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {row.roles.map((role) => (
                              <StatusBadge
                                key={role}
                                tone={role === "SUPER_ADMIN" ? "gold" : "blue"}
                              >
                                {role}
                              </StatusBadge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        {canManage ? (
                          <StaffActiveToggle staffId={row.id} isActive={row.is_active} />
                        ) : (
                          <StatusBadge tone={row.is_active ? "green" : "neutral"}>
                            {row.is_active ? "active" : "inactive"}
                          </StatusBadge>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3.5 text-[12.5px] text-ink-500">
                        {formatWhen(row.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load the staff roster." onRetryHref="/admin/staff" />
      </>
    );
  }
}
