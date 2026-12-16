import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Clock3, ShieldAlert, XCircle } from "lucide-react";
import { AccountNav } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/account/sign-out-button";
import { ProfileForm } from "@/components/account/profile-form";
import { createAccountServerClient, getCurrentBuyer } from "@/lib/supabase/account";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your Pluck Automobile business profile.",
};

const STATUS_NOTE: Record<
  string,
  { tone: "gold" | "green" | "red" | "neutral"; text: string }
> = {
  verified: {
    tone: "green",
    text: "Verified — business details are locked to protect your verification; contact details stay editable.",
  },
  pending: {
    tone: "gold",
    text: "Your application is under review — you can still correct details before the decision.",
  },
  rejected: {
    tone: "red",
    text: "Not approved — update your details below and contact sales to resubmit.",
  },
  unverified: {
    tone: "neutral",
    text: "Complete your details and submit for verification to unlock B2B ordering.",
  },
};

export default async function AccountProfilePage() {
  const buyer = await getCurrentBuyer();
  if (buyer.status === "unconfigured") {
    return (
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-6 text-center">
          <h1 className="font-display text-xl font-extrabold text-amber-900">
            Database not configured
          </h1>
        </div>
      </div>
    );
  }
  if (buyer.status === "signed_out") redirect("/account/login");

  const profile = buyer.profile;
  const status = profile?.verification_status ?? "unverified";
  const note = STATUS_NOTE[status] ?? STATUS_NOTE.unverified;

  let authEmail = profile?.email ?? "";
  if (!authEmail) {
    const supabase = await createAccountServerClient();
    const res = supabase ? await supabase.auth.getUser() : null;
    authEmail = res?.data.user?.email ?? "";
  }

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            Profile
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Business & contact details used for verification and order communication
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6">
        <AccountNav />
      </div>

      {/* Verification note */}
      <div
        className={`mb-6 rounded-xl border p-4 ${
          status === "verified"
            ? "border-emerald-200 bg-emerald-50/70"
            : status === "rejected"
              ? "border-red-200 bg-red-50/70"
              : status === "pending"
                ? "border-gold-300 bg-gold-50"
                : "border-border-subtle bg-ink-50"
        }`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-ink-600">
            {status === "verified" ? (
              <BadgeCheck className="h-5 w-5 text-emerald-600" />
            ) : status === "pending" ? (
              <Clock3 className="h-5 w-5 text-gold-600" />
            ) : status === "rejected" ? (
              <XCircle className="h-5 w-5 text-red-600" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-ink-500" />
            )}
          </span>
          <div>
            <p className="text-[13.5px] font-bold text-ink-900">
              Verification status: <span className="capitalize">{status.replace("_", " ")}</span>
            </p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-600">{note.text}</p>
            {profile?.verification_note && status !== "pending" && (
              <p className="mt-2 rounded-lg bg-white/80 px-3.5 py-2.5 text-[12.5px] text-ink-700">
                <strong className="font-semibold">Reviewer note:</strong>{" "}
                {profile.verification_note}
              </p>
            )}
          </div>
        </div>
      </div>

      <section className="surface-card p-5 md:p-6">
        <h2 className="mb-4 font-display text-base font-extrabold text-ink-950">
          Business profile
        </h2>
        <ProfileForm
          values={{
            email: authEmail,
            fullName: profile?.full_name ?? "",
            phone: profile?.phone ?? "",
            companyName: profile?.company_name ?? "",
            rcNumber: profile?.rc_number ?? "",
            businessAddress: profile?.business_address ?? "",
            verified: status === "verified",
          }}
        />
      </section>

      <p className="mt-4 text-[12.5px] leading-relaxed text-ink-500">
        Verification decisions are made by our team — this form never changes your status
        directly. Need help?{" "}
        <Link href="/contact" className="font-semibold text-brand-700">
          Contact sales
        </Link>
        .
      </p>
    </div>
  );
}
