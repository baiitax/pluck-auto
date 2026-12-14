import Link from "next/link";

/** White operational panel with optional header action. */
export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-border-subtle bg-white shadow-card ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-[15px] font-extrabold text-ink-950">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">
                {description}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

type KpiCardProps = {
  label: string;
  /** Real number, or the explicit "not configured" marker. */
  value: number | string;
  hint?: string;
  tone?: "default" | "gold" | "muted";
};

/** Dashboard KPI card — renders "Not configured" instead of a fabricated 0. */
export function KpiCard({ label, value, hint, tone = "default" }: KpiCardProps) {
  const notConfigured = value === "Not configured";
  return (
    <div className="rounded-xl border border-border-subtle bg-white p-5 shadow-card">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
        {label}
      </p>
      <p
        className={`mt-2.5 font-display text-[26px] font-extrabold leading-none ${
          notConfigured
            ? "text-[15px] font-bold text-ink-400"
            : tone === "gold"
              ? "text-gold-600"
              : tone === "muted"
                ? "text-ink-500"
                : "text-ink-950"
        }`}
      >
        {notConfigured ? "Not configured" : value}
      </p>
      {hint && (
        <p className="mt-2.5 text-[12px] leading-snug text-ink-500">{hint}</p>
      )}
    </div>
  );
}

/** Status badge used across admin tables. */
export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "green" | "gold" | "red" | "blue";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-ink-100 text-ink-600 border-ink-200",
    green: "bg-brand-50 text-brand-700 border-brand-200",
    gold: "bg-gold-50 text-gold-800 border-gold-200",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-sky-50 text-sky-700 border-sky-200",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Honest "module not built yet" panel for Phase 02B+ routes. */
export function PendingModule({
  title,
  summary,
  willInclude,
  permissionNote,
}: {
  title: string;
  summary: string;
  willInclude: string[];
  permissionNote?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-ink-300 bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone="gold">Coming in a subsequent phase</StatusBadge>
        <span className="text-[11px] font-bold uppercase tracking-widest text-ink-400">
          Phase 02A scope: not implemented
        </span>
      </div>
      <h2 className="mt-4 font-display text-lg font-extrabold text-ink-950">{title}</h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-500">{summary}</p>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">
        Planned capabilities
      </p>
      <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
        {willInclude.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-[13px] text-ink-600"
          >
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
            {item}
          </li>
        ))}
      </ul>
      {permissionNote && (
        <p className="mt-5 text-[12.5px] text-ink-400">{permissionNote}</p>
      )}
      <p className="mt-4 text-[12.5px] italic text-ink-400">
        This screen deliberately shows no operational records — no sample or
        fabricated data is ever displayed.
      </p>
    </div>
  );
}

/** Compact definition row for stat lists. */
export function StatRow({
  label,
  value,
  href,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
}) {
  const valueNode = href ? (
    <Link href={href} className="font-semibold text-brand-700 hover:underline">
      {value}
    </Link>
  ) : (
    <span className="font-semibold text-ink-900">{value}</span>
  );
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border-subtle py-2.5 last:border-0">
      <span className="text-[13px] text-ink-500">{label}</span>
      {valueNode}
    </div>
  );
}
