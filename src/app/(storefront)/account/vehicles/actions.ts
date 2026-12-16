"use server";

import { revalidatePath } from "next/cache";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";

export type VehicleResult = { ok: boolean; error?: string };

/**
 * Add one vehicle to the buyer's garage. Rows are owned by the buyer's
 * customer profile — the customer_vehicles_self policy (0001) scopes every
 * read/write to `auth.uid()`'s profile, so a session can only ever touch
 * its own vehicles.
 */
export async function addVehicle(formData: FormData): Promise<VehicleResult> {
  const make = String(formData.get("make") ?? "").trim().slice(0, 80);
  const model = String(formData.get("model") ?? "").trim().slice(0, 120);
  const year = String(formData.get("year") ?? "").trim().slice(0, 4);
  const engine = String(formData.get("engine") ?? "").trim().slice(0, 60);

  if (!make || !model) {
    return { ok: false, error: "Choose a make and a model." };
  }
  if (year && !/^\d{4}$/.test(year)) {
    return { ok: false, error: "Year must be a 4-digit year (or blank)." };
  }

  const buyer = await getCurrentBuyer();
  if (buyer.status !== "ok") {
    return { ok: false, error: "Your session expired — sign in again." };
  }
  if (!buyer.profile) {
    return {
      ok: false,
      error: "Complete your business profile before saving vehicles.",
    };
  }

  const supabase = await createAccountServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { error } = await supabase.from("customer_vehicles").insert({
    customer_id: buyer.profile.id,
    make,
    model,
    year: year || null,
    engine: engine || null,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/account");
  revalidatePath("/account/vehicles");
  return { ok: true };
}

/** Remove one vehicle from the buyer's garage (own rows only, via RLS). */
export async function removeVehicle(formData: FormData): Promise<VehicleResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "Missing vehicle." };

  const buyer = await getCurrentBuyer();
  if (buyer.status !== "ok") {
    return { ok: false, error: "Your session expired — sign in again." };
  }

  const supabase = await createAccountServerClient();
  if (!supabase) return { ok: false, error: "Database is not configured." };

  const { data, error } = await supabase
    .from("customer_vehicles")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Vehicle not found." };
  }

  revalidatePath("/account");
  revalidatePath("/account/vehicles");
  return { ok: true };
}
