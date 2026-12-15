"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { z } from "zod";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-fields";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid work email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[0-9]/, "Include at least one number"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a reachable phone number")
    .regex(/^[0-9+\-\s()]+$/, "Phone may contain digits, spaces, +, - and ()"),
  companyName: z.string().trim().min(2, "Enter your registered company name"),
  rcNumber: z.string().trim().max(40, "RC number is too long"),
  businessAddress: z.string().trim().max(300, "Address is too long"),
});

type SignupValues = z.infer<typeof signupSchema>;

/**
 * Buyer sign-up form (Phase 02B).
 *
 * Creates the Supabase Auth user, then immediately provisions the buyer
 * profile in `pending` verification state. The database guard trigger
 * (migration 0007) refuses any client-written status other than
 * unverified/pending — approval stays an admin-only action (buyers.verify).
 */
export function AccountSignupForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<SignupValues>({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    companyName: "",
    rcNumber: "",
    businessAddress: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof SignupValues, string>>>({});
  const [busy, setBusy] = useState(false);
  const [awaitingEmail, setAwaitingEmail] = useState(false);

  function set<K extends keyof SignupValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!configured || busy) return;

    setFormError(null);
    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      const issues = parsed.error.flatten().fieldErrors;
      setFieldErrors(issues as Partial<Record<keyof SignupValues, string>>);
      return;
    }
    setFieldErrors({});
    setBusy(true);

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const supabase = createBrowserClient(url, anon);

      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.fullName } },
      });

      if (error) {
        setFormError(
          error.message.includes("already registered")
            ? "An account with this email already exists — sign in instead."
            : error.message,
        );
        setBusy(false);
        return;
      }

      if (!data.session || !data.user) {
        // Email confirmation required (mailer auto-confirm disabled).
        setAwaitingEmail(true);
        setBusy(false);
        return;
      }

      const { error: profileError } = await supabase.from("customer_profiles").insert({
        auth_user_id: data.user.id,
        full_name: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        company_name: parsed.data.companyName,
        rc_number: parsed.data.rcNumber || null,
        business_address: parsed.data.businessAddress || null,
        verification_status: "pending",
        verification_submitted_at: new Date().toISOString(),
      });

      if (profileError) {
        setFormError(
          profileError.code === "23505"
            ? "A buyer profile already exists for this account."
            : `Your account was created, but the buyer profile could not be submitted: ${profileError.message}. Please contact support.`,
        );
        setBusy(false);
        return;
      }

      router.push("/account");
      router.refresh();
    } catch {
      setFormError("Could not reach the sign-up service. Please try again.");
      setBusy(false);
    }
  }

  if (awaitingEmail) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
          <MailCheck className="h-6 w-6 text-brand-700" />
        </span>
        <h2 className="font-display text-lg font-extrabold text-ink-950">Confirm your email</h2>
        <p className="text-sm leading-relaxed text-ink-600">
          We sent a confirmation link to <strong>{values.email}</strong>. Open it to activate your
          account, then sign in — your company details are already submitted for verification.
        </p>
        <ButtonLinkLogin />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {!configured && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] font-medium text-amber-800">
          Sign-up is unavailable: Supabase is not configured in this environment.
        </p>
      )}
      {formError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          {formError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" id="su-name" required error={fieldErrors.fullName}>
          <Input
            id="su-name"
            autoComplete="name"
            placeholder="Ada Obi"
            value={values.fullName}
            invalid={Boolean(fieldErrors.fullName)}
            onChange={(e) => set("fullName", e.target.value)}
            disabled={busy}
          />
        </Field>
        <Field label="Phone" id="su-phone" required error={fieldErrors.phone}>
          <Input
            id="su-phone"
            type="tel"
            autoComplete="tel"
            placeholder="0803 000 0000"
            value={values.phone}
            invalid={Boolean(fieldErrors.phone)}
            onChange={(e) => set("phone", e.target.value)}
            disabled={busy}
          />
        </Field>
      </div>

      <Field label="Work email" id="su-email" required error={fieldErrors.email}>
        <Input
          id="su-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={values.email}
          invalid={Boolean(fieldErrors.email)}
          onChange={(e) => set("email", e.target.value)}
          disabled={busy}
        />
      </Field>

      <Field
        label="Password"
        id="su-password"
        required
        error={fieldErrors.password}
        hint="At least 8 characters, including a number."
      >
        <Input
          id="su-password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={values.password}
          invalid={Boolean(fieldErrors.password)}
          onChange={(e) => set("password", e.target.value)}
          disabled={busy}
        />
      </Field>

      <div className="rounded-xl border border-border-subtle bg-ink-50/60 p-4">
        <p className="mb-3 text-[13px] font-semibold text-ink-700">Business details</p>
        <div className="space-y-4">
          <Field label="Company name" id="su-company" required error={fieldErrors.companyName}>
            <Input
              id="su-company"
              autoComplete="organization"
              placeholder="Registered trading name"
              value={values.companyName}
              invalid={Boolean(fieldErrors.companyName)}
              onChange={(e) => set("companyName", e.target.value)}
              disabled={busy}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="RC number" id="su-rc" error={fieldErrors.rcNumber}>
              <Input
                id="su-rc"
                placeholder="RC 123456"
                value={values.rcNumber}
                invalid={Boolean(fieldErrors.rcNumber)}
                onChange={(e) => set("rcNumber", e.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Business address" id="su-address" error={fieldErrors.businessAddress}>
              <Textarea
                id="su-address"
                rows={2}
                placeholder="Street, city, state"
                value={values.businessAddress}
                invalid={Boolean(fieldErrors.businessAddress)}
                onChange={(e) => set("businessAddress", e.target.value)}
                disabled={busy}
              />
            </Field>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-500">
          Your account is created immediately, but ordering stays locked until our team verifies
          these details — usually within one business day.
        </p>
      </div>

      <Button type="submit" disabled={!configured || busy} className="w-full">
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
          </>
        ) : (
          <>
            Create business account <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>

      <p className="text-center text-[13px] text-ink-500">
        Already registered?{" "}
        <Link href="/account/login" className="font-semibold text-brand-700 hover:text-brand-800">
          Sign in
        </Link>
      </p>
    </form>
  );
}

function ButtonLinkLogin() {
  return (
    <Link
      href="/account/login"
      className="inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-800 text-sm font-semibold text-white transition hover:bg-brand-700"
    >
      Go to sign in
    </Link>
  );
}
