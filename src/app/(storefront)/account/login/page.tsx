import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountLoginForm } from "@/components/account/login-form";
import { getCurrentBuyer } from "@/lib/supabase/account";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Pluck Automobile business account.",
};

export default async function AccountLoginPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  // Already signed in → straight to the account page.
  if (configured) {
    const buyer = await getCurrentBuyer();
    if (buyer.status === "ok") redirect("/account");
  }

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-700"
        >
          ← Back to store
        </Link>

        <div className="surface-card p-6 md:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50">
              <ShieldCheck className="h-5 w-5 text-brand-700" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold text-ink-950">Sign in</h1>
              <p className="text-[13px] text-ink-500">Your business account & B2B pricing</p>
            </div>
          </div>

          <Suspense fallback={null}>
            <AccountLoginForm configured={configured} />
          </Suspense>
        </div>

        <p className="mt-5 rounded-xl bg-ink-50 p-4 text-[12.5px] leading-relaxed text-ink-500">
          Business accounts are for trade customers. Orders are released only after our team
          verifies your company details. Staff sign in at{" "}
          <Link href="/admin/login" className="font-semibold text-ink-700 underline decoration-ink-300">
            /admin/login
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
