"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { z } from "zod";
import { ArrowRight, Loader2, LogIn, MailWarning } from "lucide-react";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

/**
 * Staff sign-in form. No registration path exists here on purpose —
 * administrators are provisioned through the documented bootstrap procedure
 * (docs/phase-02/03-security-and-authorization.md §7). There are no default
 * or hardcoded credentials.
 */
export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!configured || busy) return;

    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const issues = parsed.error.flatten().fieldErrors;
      setFieldErrors({ email: issues.email?.[0], password: issues.password?.[0] });
      return;
    }
    setFieldErrors({});
    setBusy(true);

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const supabase = createBrowserClient(url, anon);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setFormError(
          error.message === "Invalid login credentials"
            ? "Invalid email or password."
            : error.message,
        );
        setBusy(false);
        return;
      }
      if (!data.session) {
        setFormError("Sign-in did not produce a session. Please try again.");
        setBusy(false);
        return;
      }

      const next = searchParams.get("next");
      const destination = next && next.startsWith("/admin") ? next : "/admin";
      router.replace(destination);
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Sign-in failed. Please try again.",
      );
      setBusy(false);
    }
  }

  if (!configured) {
    return (
      <div
        role="status"
        className="rounded-xl border border-gold-300 bg-gold-50 p-5"
      >
        <div className="flex gap-3">
          <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
          <div>
            <p className="font-display text-sm font-extrabold text-gold-900">
              Administration is not connected to a database
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-gold-800/90">
              Supabase credentials are missing in this environment, so staff
              sign-in is unavailable. Configure{" "}
              <code className="rounded bg-gold-100 px-1 py-0.5 text-[11.5px]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-gold-100 px-1 py-0.5 text-[11.5px]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>
              , apply migrations, then provision the first SUPER_ADMIN using the
              bootstrap procedure in the security documentation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label
          htmlFor="admin-email"
          className="mb-1.5 block text-[13px] font-bold text-ink-700"
        >
          Work email
        </label>
        <input
          id="admin-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          aria-invalid={Boolean(fieldErrors.email)}
          className="w-full rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:opacity-60"
          placeholder="you@pluckautomobile.com"
        />
        {fieldErrors.email && (
          <p className="mt-1.5 text-[12.5px] font-semibold text-red-600">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="mb-1.5 block text-[13px] font-bold text-ink-700"
        >
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
          aria-invalid={Boolean(fieldErrors.password)}
          className="w-full rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:opacity-60"
          placeholder="••••••••"
        />
        {fieldErrors.password && (
          <p className="mt-1.5 text-[12.5px] font-semibold text-red-600">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-semibold text-red-700"
        >
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4" /> Sign in to administration
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <p className="text-center text-[12.5px] text-ink-400">
        Staff accounts are provisioned internally. There is no public
        registration.
      </p>
    </form>
  );
}
