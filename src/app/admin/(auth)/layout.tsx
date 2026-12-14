import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Centred chrome for the staff sign-in screen (no sidebar, no storefront). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-ink-950">
      <div className="flex items-center justify-between px-5 py-5 md:px-8">
        <Link href="/" className="flex items-center gap-3">
          <img src="/brand/pluck-mark.png" alt="" className="h-9 w-auto brightness-0 invert" />
          <span className="hidden font-display text-sm font-extrabold tracking-wide text-white sm:block">
            PLUCK AUTOMOBILE
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-700 px-3.5 py-2 text-[13px] font-bold text-ink-300 transition hover:border-ink-600 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Storefront
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-400">
              Administration
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
              Staff sign in
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-ink-400">
              Verified-buyer B2B operations platform. Access is restricted to
              provisioned Pluck Automobile staff.
            </p>
          </div>
          <div className="rounded-2xl border border-ink-800 bg-white p-6 shadow-2xl md:p-7">
            {children}
          </div>
          <p className="mt-5 text-center text-[12px] leading-relaxed text-ink-500">
            Unauthorised access to this system is prohibited. Sessions expire
            automatically and every administrative action is audited.
          </p>
        </div>
      </div>
    </div>
  );
}
