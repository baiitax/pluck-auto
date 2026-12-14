/**
 * Phase 02A — role/permission matrix tests.
 * Covers: SUPER_ADMIN expectations, INVENTORY_MANAGER restrictions,
 * AUDITOR read-only, FINANCE_VIEWER pricing limits, self-escalation rules,
 * and SQL ↔ TypeScript matrix parity (migration 0003).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  ADMIN_ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  canAssignRole,
  hasAnyPermission,
  hasPermission,
  isAdminRole,
  isPermission,
  permissionsForRoles,
} from "../src/lib/admin/permissions";

const REPO_ROOT = path.resolve(__dirname, "../..");

test("all nine internal roles exist in the matrix", () => {
  assert.equal(ADMIN_ROLES.length, 9);
  for (const role of [
    "SUPER_ADMIN",
    "ADMIN",
    "INVENTORY_MANAGER",
    "ORDER_MANAGER",
    "BUYER_MANAGER",
    "PROCUREMENT_MANAGER",
    "FULFILMENT_MANAGER",
    "FINANCE_VIEWER",
    "AUDITOR",
  ]) {
    assert.ok(isAdminRole(role), `${role} must be a known role`);
    assert.ok(ROLE_PERMISSIONS[role as (typeof ADMIN_ROLES)[number]].length > 0);
  }
});

test("SUPER_ADMIN has every permission", () => {
  for (const permission of PERMISSIONS) {
    assert.ok(
      hasPermission("SUPER_ADMIN", permission),
      `SUPER_ADMIN must hold ${permission}`,
    );
  }
});

test("ADMIN has general administration but not staff.manage (restricted action)", () => {
  for (const permission of PERMISSIONS) {
    if (permission === "staff.manage") {
      assert.ok(!hasPermission("ADMIN", permission));
    } else {
      assert.ok(hasPermission("ADMIN", permission), `ADMIN must hold ${permission}`);
    }
  }
});

test("INVENTORY_MANAGER cannot manage staff or write orders", () => {
  assert.ok(hasPermission("INVENTORY_MANAGER", "inventory.write"));
  assert.ok(hasPermission("INVENTORY_MANAGER", "inventory.read"));
  assert.ok(!hasPermission("INVENTORY_MANAGER", "staff.manage"));
  assert.ok(!hasPermission("INVENTORY_MANAGER", "staff.read"));
  assert.ok(!hasPermission("INVENTORY_MANAGER", "orders.write"));
  assert.ok(!hasPermission("INVENTORY_MANAGER", "pricing.approve"));
});

test("AUDITOR is strictly read-only (no write/verify/approve permissions)", () => {
  const auditorPerms = ROLE_PERMISSIONS.AUDITOR;
  assert.ok(auditorPerms.includes("audit.read"));
  for (const permission of auditorPerms) {
    assert.ok(
      !permission.endsWith(".write") &&
        !permission.endsWith(".verify") &&
        !permission.endsWith(".approve") &&
        permission !== "staff.manage",
      `AUDITOR must not hold mutating permission ${permission}`,
    );
  }
});

test("FINANCE_VIEWER cannot change selling prices", () => {
  assert.ok(hasPermission("FINANCE_VIEWER", "pricing.read"));
  assert.ok(!hasPermission("FINANCE_VIEWER", "pricing.approve"));
  assert.ok(!hasPermission("FINANCE_VIEWER", "products.write"));
});

test("unknown roles and permissions fail closed", () => {
  assert.ok(!hasPermission("SUPERWOMAN", "products.read"));
  assert.ok(!hasPermission("SUPER_ADMIN", "products.destroy"));
  assert.ok(!isAdminRole("root"));
  assert.ok(!isPermission("products.delete"));
  assert.deepEqual(permissionsForRoles(["NOT_A_ROLE"]), []);
});

test("permissionsForRoles unions multiple roles without duplicates", () => {
  const perms = permissionsForRoles(["INVENTORY_MANAGER", "ORDER_MANAGER", "FAKE"]);
  assert.ok(perms.includes("inventory.write"));
  assert.ok(perms.includes("orders.write"));
  assert.equal(new Set(perms).size, perms.length);
  // sorted for stable rendering
  assert.deepEqual(perms, [...perms].sort());
});

test("hasAnyPermission grants access when one required permission matches", () => {
  assert.ok(hasAnyPermission(["AUDITOR"], ["audit.read", "staff.manage"]));
  assert.ok(!hasAnyPermission(["FINANCE_VIEWER"], ["staff.manage", "orders.write"]));
});

test("staff cannot assign themselves SUPER_ADMIN; only SUPER_ADMIN grants it", () => {
  // A plain ADMIN trying to grant SUPER_ADMIN
  assert.equal(canAssignRole(["ADMIN"], "SUPER_ADMIN"), false);
  // An AUDITOR trying to grant anything
  assert.equal(canAssignRole(["AUDITOR"], "ORDER_MANAGER"), false);
  // A user with no roles
  assert.equal(canAssignRole([], "ADMIN"), false);
  // Only SUPER_ADMIN can grant SUPER_ADMIN
  assert.equal(canAssignRole(["SUPER_ADMIN"], "SUPER_ADMIN"), true);
  // SUPER_ADMIN can grant other roles
  assert.equal(canAssignRole(["SUPER_ADMIN"], "INVENTORY_MANAGER"), true);
  // ADMIN (staff.manage-adjacent path) can grant non-super roles
  assert.equal(canAssignRole(["ADMIN"], "BUYER_MANAGER"), true);
  // Unknown target role
  assert.equal(canAssignRole(["SUPER_ADMIN"], "HACKER"), false);
});

test("migration 0003 seeds the same role → permission matrix as TypeScript", () => {
  const sql = readFileSync(
    path.join(REPO_ROOT, "supabase/migrations/0003_admin_security_foundation.sql"),
    "utf8",
  );

  // Extract ('ROLE','permission.key') pairs from the seed VALUES block.
  const pairs = new Map<string, Set<string>>();
  const pairRe = /\('([A-Z_]+)','([a-z]+(?:\.[a-z]+)+)'\)/g;
  let match: RegExpExecArray | null;
  while ((match = pairRe.exec(sql)) !== null) {
    const [, role, permission] = match;
    if (!pairs.has(role)) pairs.set(role, new Set());
    pairs.get(role)!.add(permission);
  }

  // Every SQL role is a known TS role.
  for (const role of pairs.keys()) {
    assert.ok(isAdminRole(role), `SQL seeds unknown role ${role}`);
  }

  // SQL → TS
  for (const [role, permissions] of pairs) {
    for (const permission of permissions) {
      assert.ok(isPermission(permission), `SQL seeds unknown permission ${permission}`);
      assert.ok(
        ROLE_PERMISSIONS[role as (typeof ADMIN_ROLES)[number]].includes(
          permission as (typeof PERMISSIONS)[number],
        ),
        `SQL grants ${role}.${permission} but TypeScript matrix does not`,
      );
    }
  }

  // TS → SQL (parity both ways)
  for (const role of ADMIN_ROLES) {
    const sqlPerms = pairs.get(role) ?? new Set<string>();
    for (const permission of ROLE_PERMISSIONS[role]) {
      assert.ok(
        sqlPerms.has(permission),
        `TypeScript grants ${role}.${permission} but migration 0003 does not seed it`,
      );
    }
    assert.equal(
      sqlPerms.size,
      ROLE_PERMISSIONS[role].length,
      `${role}: SQL/TS permission count mismatch`,
    );
  }
});
