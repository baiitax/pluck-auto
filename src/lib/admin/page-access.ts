/**
 * Server-side page access resolution for admin pages.
 * Centralises the outcomes every /admin page must handle honestly:
 * ready, database-unconfigured, unauthenticated (redirect), denied.
 */

import { redirect } from "next/navigation";
import { requirePermission, requireStaff, type StaffIdentity } from "@/lib/admin/auth";
import type { Permission } from "@/lib/admin/permissions";

export type PageAccess =
  | { kind: "ready"; staff: StaffIdentity }
  | { kind: "unconfigured" }
  | { kind: "denied"; detail: string; permission?: string };

export async function guardPage(permission?: Permission): Promise<PageAccess> {
  const decision = permission
    ? await requirePermission(permission)
    : await requireStaff();

  if (decision.ok) return { kind: "ready", staff: decision.staff };

  if (decision.reason === "unconfigured") return { kind: "unconfigured" };

  if (decision.reason === "unauthenticated") {
    // The panel layout normally catches this first; redirect defensively so
    // an expired session between layout and page never renders content.
    redirect("/admin/login");
  }

  if (decision.reason === "missing_permission") {
    return {
      kind: "denied",
      detail: decision.detail || "You do not have permission for this area.",
      permission,
    };
  }

  return {
    kind: "denied",
    detail:
      decision.detail === "no_staff_role"
        ? "Your account has no staff role assigned, so it cannot access administration. Ask a SUPER_ADMIN to provision your role."
        : decision.detail === "inactive"
          ? "This staff account is deactivated. Contact an administrator."
          : decision.detail || "Access denied.",
    permission,
  };
}
