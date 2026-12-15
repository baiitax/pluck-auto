import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { AccountSignupForm } from "@/components/account/signup-form";
import { getCurrentBuyer } from "@/lib/supabase/account";

export const metadata: Metadata = {
  title: "Create business account",
  description: "Register a Pluck Automobile business account for verified B2B ordering.",
};

export default async function AccountSignupPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  // Already signed in → the profile exists (or is being created); go to account.
  if (configured) {
    const buyer = await getCurrentBuyer();
    if (buyer.status === "ok") redirect("/account");
  }

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="mx-auto w-full max-w-lg">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-700"
        >
          ← Back to store
        </Link>

        <div className="surface-card p-6 md:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-100">
              <Store className="h-5 w-5 text-gold-700" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold text-ink-950">
                Create a business account
              </h1>
              <p className="text-[13px] text-ink-500">
                Verified companies unlock B2B ordering & trade pricing
              </p>
            </div>
          </div>

          <AccountSignupForm configured={configured} />
        </div>

        <p className="mt-5 rounded-xl bg-ink-50 p-4 text-[12.5px] leading-relaxed text-ink-500">
          Registration is for trade customers only. Our team reviews every application against the
          details you provide; approval is manual and never automatic. Prefer to talk first?{" "}
          <Link href="/contact" className="font-semibold text-ink-700 underline decoration-ink-300">
            Contact sales
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
