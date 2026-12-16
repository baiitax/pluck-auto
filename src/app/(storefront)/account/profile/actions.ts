"use server";

import { revalidatePath } from "next/cache";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";

export type ProfileResult = { ok: boolean; error?: string };

const MAX = { name: 120, phone: 40, company: 160, rc: 60, address: 240 } as const;

/**
 * Update the signed-in buyer's business profile.
 *
 * - Only contact/business fields are written — verification_status and the
 *   reviewer's note are never touched (the 0007 guard trigger would refuse
 *   status changes without buyers.verify anyway).
 * - Once a company is verified, the business fields (company, RC number,
 *   address) are locked: editing them would silently invalidate the
 *   verification the team granted. Contact fields stay editable.
 * - customer_profiles_self_update (0001) scopes the row to auth.uid().
 */
export async function updateProfile(formData: FormData): Promise<ProfileResult> {
  const buyer = await getCurrentBuyer();
  if (buyer.status !== "ok") {
    return { ok: false, error: "Your session expired — sign in again." };
  }

  const str = (key: string, max: number) =>
    String(formData.get(key) ?? "").trim().slice(0, max);

  const fullName = str("full_name", MAX.name);
  const phone = str("phone", MAX.phone);
  const companyName = str("company_name", MAX.company);
  const rcNumber = str("rc_number", MAX.rc);
  const businessAddress = str("business_address", MAX.address);

  if (phone && !/^[+\d][\d\s()-]{5,}$/.test(phone)) {
    return { ok: false, error: "Enter a valid phone number." };
  }

  const isVerified = buyer.profile?.verification_status === "verified";
  if (isVerified && !companyName) {
    return {
      ok: false,
      error: "A verified profile must keep its company name — contact sales to change it.",
    };
  }

  const supabase = await createAccountServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const patch = isVerified
    ? // Business fields locked post-verification — contact fields only.
      { full_name: fullName || null, phone: phone || null }
    : {
        full_name: fullName || null,
        phone: phone || null,
        company_name: companyName || null,
        rc_number: rcNumber || null,
        business_address: businessAddress || null,
      };

  if (!buyer.profile) {
    // First-time profile creation (self_write policy requires auth.uid match).
    const { data: authUser } = await supabase.auth.getUser();
    const { error } = await supabase.from("customer_profiles").insert({
      auth_user_id: buyer.userId,
      email: authUser.user?.email ?? null,
      ...patch,
      verification_status: "unverified",
    });
    if (error) return { ok: false, error: error.message };
  } else {
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(patch)
      .eq("id", buyer.profile.id)
      .select("id");
    if (error) return { ok: false, error: error.message };
    if (!data || data.length === 0) {
      return { ok: false, error: "Profile not found — refresh and try again." };
    }
  }

  revalidatePath("/account");
  revalidatePath("/account/profile");
  return { ok: true };
}
