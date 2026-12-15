import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Cookie-aware Supabase client for the buyer account area (Phase 02B).
 *
 * Mirrors src/lib/admin/auth.ts:createAdminServerClient: sessions come from
 * Supabase Auth via @supabase/ssr httpOnly cookies (written by the browser
 * client on sign-in/sign-up), so every server component and route handler in
 * /account sees the signed-in buyer. Queries run under that session and are
 * constrained by the RLS policies in migrations 0001 + 0007 — no service-role
 * key is ever used here.
 */
export async function createAccountServerClient(
  opts: { extraHeaders?: Record<string, string> } = {},
): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    // e.g. checkout passes X-Owner-Key here so INSERT…RETURNING can read the
    // row back under the orders_read_owner capability branch.
    ...(opts.extraHeaders ? { global: { headers: opts.extraHeaders } } : {}),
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

export type BuyerProfileRow = {
  id: string;
  auth_user_id: string | null;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  company_name: string | null;
  rc_number: string | null;
  business_address: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  verification_note: string | null;
  verification_submitted_at: string | null;
  verified_at: string | null;
  created_at: string;
};

export type BuyerSessionResult =
  | { status: "unconfigured" }
  | { status: "signed_out" }
  | { status: "ok"; userId: string; profile: BuyerProfileRow | null };

/** Resolve the signed-in buyer and their verification profile (server-side). */
export async function getCurrentBuyer(): Promise<BuyerSessionResult> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return { status: "unconfigured" };
  }

  let supabase: SupabaseClient;
  try {
    const client = await createAccountServerClient();
    if (!client) return { status: "unconfigured" };
    supabase = client;
  } catch {
    return { status: "signed_out" };
  }

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { status: "signed_out" };

    const { data: profile } = await supabase
      .from("customer_profiles")
      .select(
        "id, auth_user_id, full_name, phone, email, company_name, rc_number, business_address, verification_status, verification_note, verification_submitted_at, verified_at, created_at",
      )
      .eq("auth_user_id", data.user.id)
      .maybeSingle();

    return { status: "ok", userId: data.user.id, profile: profile ?? null };
  } catch {
    return { status: "signed_out" };
  }
}
