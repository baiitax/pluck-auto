/**
 * Pluck Automobile — administration role & permission matrix (Phase 02A).
 *
 * This module is deliberately self-contained (no imports) so it can be
 * consumed both by the application and by the dependency-free unit test
 * suite (tests/admin-permissions.test.ts).
 *
 * The SQL seed in supabase/migrations/0003_admin_security_foundation.sql
 * mirrors this matrix exactly; a parity test asserts the two never drift.
 *
 * SERVER-SIDE ENFORCEMENT ONLY: never trust a role or permission value that
 * arrives from the client. Roles are resolved from staff_role_assignments
 * in the database on every request.
 */

export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
  "BUYER_MANAGER",
  "PROCUREMENT_MANAGER",
  "FULFILMENT_MANAGER",
  "FINANCE_VIEWER",
  "AUDITOR",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const PERMISSIONS = [
  "admin.settings",
  "products.read",
  "products.write",
  "suppliers.read",
  "suppliers.write",
  "inventory.read",
  "inventory.write",
  "orders.read",
  "orders.write",
  "buyers.read",
  "buyers.verify",
  "pricing.read",
  "pricing.approve",
  "reports.read",
  "audit.read",
  "staff.read",
  "staff.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Explicit role → permission matrix. Single source of truth in application code. */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  SUPER_ADMIN: [...PERMISSIONS],
  ADMIN: PERMISSIONS.filter((p) => p !== "staff.manage"),
  INVENTORY_MANAGER: [
    "products.read",
    "inventory.read",
    "inventory.write",
    "reports.read",
  ],
  ORDER_MANAGER: ["products.read", "orders.read", "orders.write", "reports.read"],
  BUYER_MANAGER: [
    "products.read",
    "buyers.read",
    "buyers.verify",
    "orders.read",
    "reports.read",
  ],
  PROCUREMENT_MANAGER: [
    "products.read",
    "suppliers.read",
    "suppliers.write",
    "inventory.read",
    "reports.read",
  ],
  FULFILMENT_MANAGER: [
    "products.read",
    "orders.read",
    "orders.write",
    "inventory.read",
    "reports.read",
  ],
  FINANCE_VIEWER: ["products.read", "pricing.read", "orders.read", "reports.read"],
  AUDITOR: [
    "products.read",
    "suppliers.read",
    "inventory.read",
    "orders.read",
    "buyers.read",
    "pricing.read",
    "reports.read",
    "audit.read",
    "staff.read",
  ],
};

const ROLE_SET: ReadonlySet<string> = new Set(ADMIN_ROLES);
const PERMISSION_SET: ReadonlySet<string> = new Set(PERMISSIONS);

export function isAdminRole(value: string): value is AdminRole {
  return ROLE_SET.has(value);
}

export function isPermission(value: string): value is Permission {
  return PERMISSION_SET.has(value);
}

/** Does this role grant this permission? Unknown roles/permissions are denied. */
export function hasPermission(role: string, permission: string): boolean {
  if (!isAdminRole(role) || !isPermission(permission)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Union of permissions across a staff member's assigned roles.
 * Unknown role names are ignored (fail closed).
 */
export function permissionsForRoles(roles: readonly string[]): Permission[] {
  const granted = new Set<Permission>();
  for (const role of roles) {
    if (!isAdminRole(role)) continue;
    for (const permission of ROLE_PERMISSIONS[role]) granted.add(permission);
  }
  return [...granted].sort();
}

/** Does this staff member hold at least one of the required permissions? */
export function hasAnyPermission(
  roles: readonly string[],
  required: readonly Permission[],
): boolean {
  const granted = permissionsForRoles(roles);
  return required.some((p) => granted.includes(p));
}

/**
 * Role assignments are performed exclusively by staff.manage holders through
 * trusted server processes. This helper exists so any future assignment code
 * path can assert the rule "staff cannot assign themselves SUPER_ADMIN":
 * only SUPER_ADMIN (and, for other roles, staff.manage holders) may assign,
 * and only SUPER_ADMIN may grant the SUPER_ADMIN role.
 */
export function canAssignRole(
  actorRoles: readonly string[],
  targetRole: string,
): boolean {
  if (!isAdminRole(targetRole)) return false;
  const actor = new Set(actorRoles);
  if (targetRole === "SUPER_ADMIN") return actor.has("SUPER_ADMIN");
  return actor.has("SUPER_ADMIN") || actor.has("ADMIN");
}
