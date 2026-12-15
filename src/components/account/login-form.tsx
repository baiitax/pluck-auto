"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { z } from "zod";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-fields";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

/**
 * Buyer sign-in form (Phase 02B). Writes the Supabase Auth session into
 * httpOnly cookies via @supabase/ssr so middleware and server components see
 * it. Staff do not sign in here — that path is /admin/login, and the two
 * surfaces stay deliberately separate.
 */
export function AccountLoginForm({ configured }: { configured: boolean }) {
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
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setFormError(
          error.message === "Invalid login credentials"
            ? "That email and password combination is not recognised."
            : error.message,
        );
        setBusy(false);
        return;
      }

      const next = searchParams.get("next");
      router.push(next && next.startsWith("/") ? next : "/account");
      router.refresh();
    } catch {
      setFormError("Could not reach the sign-in service. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {!configured && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] font-medium text-amber-800">
          Buyer accounts are unavailable: Supabase is not configured in this environment.
        </p>
      )}
      {formError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          {formError}
        </p>
      )}

      <Field label="Email address" id="account-email" required error={fieldErrors.email}>
        <Input
          id="account-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          invalid={Boolean(fieldErrors.email)}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!configured || busy}
        />
      </Field>

      <Field label="Password" id="account-password" required error={fieldErrors.password}>
        <Input
          id="account-password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          invalid={Boolean(fieldErrors.password)}
          onChange={(e) => setPassword(e.target.value)}
          disabled={!configured || busy}
        />
      </Field>

      <Button type="submit" disabled={!configured || busy} className="w-full">
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
          </>
        ) : (
          <>
            Sign in <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>

      <p className="text-center text-[13px] text-ink-500">
        New here?{" "}
        <Link href="/account/signup" className="font-semibold text-brand-700 hover:text-brand-800">
          Create a business account
        </Link>
      </p>
    </form>
  );
}
