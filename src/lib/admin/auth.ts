/**
 * Server-side staff authentication & authorization (Phase 02A).
 *
 * - Sessions come from Supabase Auth via @supabase/ssr httpOnly cookies.
 * - Identity and roles are resolved from the database on EVERY request;
 *   role/permission values are never read from the client.
 * - No service-role key is used here: queries run under the signed-in user's
 *   session and are constrained by the RLS policies in migration 0003.
 * - When Supabase is not configured every helper reports "unconfigured" so
 *   pages can show an honest connection warning instead of fake data.
 */

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  permissionsForRoles,
  type Permission,
} from "@/lib/admin/permissions";

export type StaffIdentity = {
  profileId: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: Permission[];
};

export type StaffAuthResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "not_staff" }
  | { status: "inactive" }
  | { status: "error"; message: string }
  | { status: "authenticated"; staff: StaffIdentity };

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Cookie-aware Supabase client for server components / route handlers.
 * Returns null when credentials are absent.
 */
export async function createAdminServerClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(list) {
        try {
          for (const { name, value, options } of list) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot set cookies — middleware refreshes them.
        }
      },
    },
  });
}

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  staff_role_assignments: { staff_roles: { name: string } | null }[] | null;
};

/**
 * Resolve the signed-in staff member (server-side, authoritative).
 * Never trusts client-provided role values.
 */
export async function getCurrentStaff(): Promise<StaffAuthResult> {
  if (!isSupabaseAuthConfigured()) return { status: "unconfigured" };

  let supabase: SupabaseClient | null;
  try {
    supabase = await createAdminServerClient();
  } catch {
    return { status: "error", message: "Could not open a database session." };
  }
  if (!supabase) return { status: "unconfigured" };

  let userId: string | undefined;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { status: "unauthenticated" };
    userId = data.user.id;
  } catch {
    return { status: "error", message: "Session verification failed." };
  }

  try {
    const { data, error } = await supabase
      .from("staff_profiles")
      // FK hint is mandatory: staff_role_assignments holds TWO foreign keys
      // to staff_profiles (staff_profile_id + assigned_by, migration 0003).
      // Without the hint PostgREST rejects the embed with PGRST201
      // ("more than one relationship was found") — found by the hosted
      // acceptance run (docs/phase-02/evidence/hosted-auth-session-tests.log).
      .select(
        "id, full_name, email, is_active, staff_role_assignments!staff_role_assignments_staff_profile_id_fkey(staff_roles(name))",
      )
      .eq("auth_user_id", userId!)
      .maybeSingle();

    if (error) return { status: "error", message: error.message };
    const row = data as StaffRow | null;
    if (!row) return { status: "not_staff" };
    if (!row.is_active) return { status: "inactive" };

    const roles = (row.staff_role_assignments ?? [])
      .map((a) => a.staff_roles?.name)
      .filter((n): n is string => Boolean(n));

    return {
      status: "authenticated",
      staff: {
        profileId: row.id,
        fullName: row.full_name,
        email: row.email,
        roles,
        permissions: permissionsForRoles(roles),
      },
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Staff lookup failed.",
    };
  }
}

export type AccessDecision =
  | { ok: true; staff: StaffIdentity }
  | { ok: false; reason: "unconfigured" | "unauthenticated" | "forbidden"; detail?: string };

/**
 * requireStaff() — gate for every /admin (panel) route.
 * - unconfigured → forbidden w/ detail "unconfigured" (page shows a
 *   database-connection warning; no data is queried)
 * - unauthenticated → forbidden (layout redirects to /admin/login)
 * - not staff / inactive / error → forbidden (403 screen)
 */
export async function requireStaff(): Promise<AccessDecision> {
  const result = await getCurrentStaff();
  switch (result.status) {
    case "authenticated":
      return { ok: true, staff: result.staff };
    case "unauthenticated":
      return { ok: false, reason: "unauthenticated" };
    case "unconfigured":
      return { ok: false, reason: "unconfigured", detail: "unconfigured" };
    case "not_staff":
      return {
        ok: false,
        reason: "forbidden",
        detail: "no_staff_role",
      };
    case "inactive":
      return { ok: false, reason: "forbidden", detail: "inactive" };
    case "error":
      return { ok: false, reason: "forbidden", detail: result.message };
  }
}

/**
 * requirePermission() — server-side permission gate for individual admin
 * pages. Returns the same decisions as requireStaff() plus "missing_permission".
 */
export async function requirePermission(
  permission: Permission,
): Promise<
  AccessDecision | { ok: false; reason: "missing_permission"; detail: string }
> {
  const decision = await requireStaff();
  if (!decision.ok) return decision;
  if (!decision.staff.permissions.includes(permission)) {
    return {
      ok: false,
      reason: "missing_permission",
      detail: `This area requires the “${permission}” permission.`,
    };
  }
  return decision;
}


/**
 * requireSupplier() — gate for the /admin/supplier portal.
 * Same identity resolution as requireStaff(), then requires the SUPPLIER
 * role (a role that carries no matrix permissions — supplier scoping is
 * enforced by RLS policies keyed on current_supplier_id()).
 */
export async function requireSupplier(): Promise<AccessDecision> {
  const decision = await requireStaff();
  if (!decision.ok) return decision;
  if (!decision.staff.roles.includes("SUPPLIER")) {
    return { ok: false, reason: "forbidden", detail: "not_supplier" };
  }
  return decision;
}
