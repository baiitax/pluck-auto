"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";

export type ProvisionResult = { ok: boolean; error?: string };

const FRIENDLY: Record<string, string> = {
  staff_manage_required: "You do not have permission to provision accounts.",
  unknown_supplier: "Choose a valid supplier.",
  invalid_email: "Enter a valid email address.",
  password_too_short: "Password must be at least 8 characters.",
  name_required: "Full name is required.",
  email_already_staff: "That email already has a staff account.",
  supplier_role_missing: "SUPPLIER role is missing from the database — run migration 0010.",
};

function friendly(raw: string | undefined): string {
  if (!raw) return "Provisioning failed.";
  for (const [key, msg] of Object.entries(FRIENDLY)) {
    if (raw.includes(key)) return msg;
  }
  return raw;
}

/**
 * Create a supplier portal login in one atomic RPC (migration 0010):
 * auth user + staff profile + SUPPLIER role + supplier link. Guarded
 * server-side by staff.manage — no service-role key enters the app.
 */
export async function createSupplierLogin(formData: FormData): Promise<ProvisionResult> {
  const gate = await requirePermission("staff.manage");
  if (!gate.ok) {
    return { ok: false, error: "You do not have permission to provision accounts." };
  }

  const full_name = String(formData.get("full_name") ?? "").trim().slice(0, 120);
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 40);
  const password = String(formData.get("password") ?? "");
  const supplier_id = String(formData.get("supplier_id") ?? "");

  if (!full_name) return { ok: false, error: "Full name is required." };
  if (!email.includes("@")) return { ok: false, error: "Enter a valid email address." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (!supplier_id) return { ok: false, error: "Choose a supplier." };

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { error } = await supabase.rpc("admin_provision_supplier", {
    p_email: email,
    p_password: password,
    p_full_name: full_name,
    p_phone: phone || null,
    p_supplier_id: supplier_id,
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/admin/staff");
  return { ok: true };
}

/** Activate or deactivate a staff account (staff.manage, audited by RLS). */
export async function toggleStaffActive(formData: FormData): Promise<ProvisionResult> {
  const gate = await requirePermission("staff.manage");
  if (!gate.ok) {
    return { ok: false, error: "You do not have permission to change staff status." };
  }

  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("next") ?? "") === "active";
  if (!id) return { ok: false, error: "Missing staff member." };

  const supabase = await createAdminServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { data, error } = await supabase
    .from("staff_profiles")
    .update({ is_active: next })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) return { ok: false, error: "Staff member not found." };

  revalidatePath("/admin/staff");
  return { ok: true };
}
