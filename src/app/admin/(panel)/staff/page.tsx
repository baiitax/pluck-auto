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

export const metadata: Metadata = { title: "Staff" };

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  staff_role_assignments: { staff_roles: { name: string } | null }[] | null;
};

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
 * Staff roster (admin portal build-out, Batch 1) — read-only.
 *
 * Reads run under the staff session (staff.read via staff_profiles_admin_
 * read). Role provisioning and activation controls are deliberately absent:
 * the database has no staff write policy yet, and this page will not offer
 * actions the data layer would silently refuse. Role assignment lands with
 * the staff.manage module (server-side only — never a public form).
 */
export default async function AdminStaffPage() {
  const access = await guardPage("staff.read");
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
    const { data, error } = await supabase
      .from("staff_profiles")
      .select(
        // Explicit FK hint: staff_role_assignments references staff_profiles
        // twice (staff_profile_id + assigned_by), so PostgREST refuses an
        // unqualified embed with "more than one relationship".
        "id, full_name, email, phone, is_active, created_at, staff_role_assignments!staff_role_assignments_staff_profile_id_fkey(staff_roles(name))",
      )
      .order("full_name");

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
      roles: (row.staff_role_assignments ?? [])
        .map((a) => a.staff_roles?.name)
        .filter((n): n is string => Boolean(n))
        .sort(),
    }));

    const activeCount = rows.filter((r) => r.is_active).length;

    return (
      <>
        {header}
        <Panel
          title="Administration roster"
          description={`${rows.length} staff member(s) · ${activeCount} active. Read-only in this release — role assignment and activation controls arrive with the staff.manage module.`}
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
                        <StatusBadge tone={row.is_active ? "green" : "neutral"}>
                          {row.is_active ? "active" : "inactive"}
                        </StatusBadge>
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
