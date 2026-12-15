"use server";

import { revalidatePath } from "next/cache";
import { createAdminServerClient, requirePermission } from "@/lib/admin/auth";

export type BuyerDecisionResult = { ok: boolean; error?: string };

/**
 * Approve or reject a buyer's verification (Phase 02B).
 *
 * Runs under the signed-in staff session — no service-role key. Two database
 * layers back it independently: the customer_profiles_admin_verify RLS policy
 * (buyers.verify) and the verification guard trigger, which refuses any
 * transition into `verified`/`rejected` unless the session holds buyers.verify.
 * Only rows still `pending` are actionable; the note is recorded on the row.
 */
export async function decideBuyer(formData: FormData): Promise<BuyerDecisionResult> {
  const profileId = String(formData.get("profileId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);

  if (!profileId || (intent !== "verify" && intent !== "reject")) {
    return { ok: false, error: "Invalid verification request." };
  }

  const decision = await requirePermission("buyers.verify");
  if (!decision.ok) {
    return {
      ok: false,
      error:
        decision.reason === "missing_permission"
          ? "Your role does not include buyers.verify."
          : "You are not authorised to verify buyers.",
    };
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return { ok: false, error: "Database is not configured." };
  }

  const patch =
    intent === "verify"
      ? {
          verification_status: "verified" as const,
          verification_note: note || null,
          verified_at: new Date().toISOString(),
          verified_by: decision.staff.profileId,
        }
      : {
          verification_status: "rejected" as const,
          verification_note: note || "Rejected during review.",
        };

  const { error } = await supabase
    .from("customer_profiles")
    .update(patch)
    .eq("id", profileId)
    .eq("verification_status", "pending");

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/buyers");
  return { ok: true };
}
