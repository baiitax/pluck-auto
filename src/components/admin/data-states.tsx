import Link from "next/link";
import { AlertTriangle, DatabaseZap, Inbox, Lock, RefreshCw } from "lucide-react";

/** Honest database-connection warning — never replaced with fallback data. */
export function DatabaseWarning({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="status"
      className={`rounded-xl border border-gold-300 bg-gold-50 p-4 ${compact ? "" : "p-5"}`}
    >
      <div className="flex gap-3">
        <DatabaseZap className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
        <div>
          <p className="font-display text-sm font-extrabold text-gold-900">
            Database not connected
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-gold-800/90">
            Supabase credentials are not configured in this environment, so
            administration data cannot be loaded. No fallback or seed values are
            shown as live records. Configure{" "}
            <code className="rounded bg-gold-100 px-1 py-0.5 text-[11.5px]">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="rounded bg-gold-100 px-1 py-0.5 text-[11.5px]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            and apply migration 0003 to enable this dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}

/** 403 — authenticated user without staff role, inactive staff, or missing permission. */
export function AccessDenied({
  detail,
  permission,
}: {
  detail: string;
  permission?: string;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border-subtle bg-white p-8 text-center shadow-card">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
        <Lock className="h-5 w-5 text-red-600" />
      </span>
      <h1 className="mt-4 font-display text-xl font-extrabold text-ink-950">
        Access denied
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-500">{detail}</p>
      {permission && (
        <p className="mt-2 text-[13px] text-ink-400">
          Required permission:{" "}
          <code className="rounded bg-ink-100 px-1.5 py-0.5 text-[12px] font-semibold text-ink-700">
            {permission}
          </code>
        </p>
      )}
      <div className="mt-5 flex justify-center gap-3">
        <Link
          href="/admin"
          className="rounded-lg bg-brand-800 px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-brand-700"
        >
          Back to dashboard
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-[13px] font-bold text-ink-700 transition hover:bg-ink-50"
        >
          Storefront
        </Link>
      </div>
    </div>
  );
}

/** Query failure — surfaced honestly, never substituted with sample data. */
export function ErrorState({
  message,
  onRetryHref,
}: {
  message: string;
  onRetryHref?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-5"
    >
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        <div>
          <p className="font-display text-sm font-extrabold text-red-900">
            Could not load administration data
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-red-800">{message}</p>
          {onRetryHref && (
            <Link
              href={onRetryHref}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-[12.5px] font-bold text-red-700 transition hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** Empty state for real zero-row results (e.g. no audit events yet). */
export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-ink-200 bg-white px-6 py-10 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink-100 text-ink-500">
        {icon ?? <Inbox className="h-5 w-5" />}
      </span>
      <p className="mt-3 font-display text-sm font-extrabold text-ink-900">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-500">
        {description}
      </p>
    </div>
  );
}

/** Loading skeleton for dashboard panels. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-lg bg-ink-100/80 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border-subtle bg-white p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-white p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-5/6" />
          <Skeleton className="mt-2 h-3 w-4/6" />
        </div>
        <div className="rounded-xl border border-border-subtle bg-white p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-5/6" />
          <Skeleton className="mt-2 h-3 w-4/6" />
        </div>
      </div>
    </div>
  );
}
