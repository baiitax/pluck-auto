"use client";

import { useMemo, useState } from "react";
import { Boxes, CheckCircle2, Clock, Search, X, XCircle } from "lucide-react";
import { EmptyState } from "@/components/admin/data-states";
import { Panel } from "@/components/admin/panels";
import { cn } from "@/lib/utils";

export type ProductCatalogueRow = {
  id: string;
  supplier_sku: string;
  supplier_product_name: string;
  supplier_part_number: string | null;
  review_status: string;
  updated_at: string;
  products: { name: string; part_number: string | null } | null;
};

type StatusKey = "all" | "mapped" | "pending" | "rejected";

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; cardPill: string }
> = {
  mapped: {
    pill: "border-brand-200 bg-brand-50 text-brand-700",
    dot: "bg-brand-500",
    cardPill: "border-brand-200 bg-brand-50 text-brand-700",
  },
  pending: {
    pill: "border-gold-200 bg-gold-50 text-gold-800",
    dot: "bg-gold-500",
    cardPill: "border-gold-200 bg-gold-50 text-gold-800",
  },
  rejected: {
    pill: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-500",
    cardPill: "border-red-200 bg-red-50 text-red-700",
  },
};

const NEUTRAL_PILL = "border-ink-200 bg-ink-100 text-ink-600";
const NEUTRAL_DOT = "bg-ink-400";

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function statusPill(status: string, variant: "table" | "card") {
  const style = STATUS_STYLES[status];
  const pill =
    (variant === "card" ? style?.cardPill : style?.pill) ?? NEUTRAL_PILL;
  const dot = style?.dot ?? NEUTRAL_DOT;
  // Table keeps the raw lowercase status (QA contract); cards title-case it.
  const label = variant === "card" ? status.charAt(0).toUpperCase() + status.slice(1) : status;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
        pill,
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}

function StatTile({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "neutral" | "green" | "gold" | "red";
}) {
  const tones = {
    neutral: "bg-ink-100 text-ink-600",
    green: "bg-brand-50 text-brand-700",
    gold: "bg-gold-50 text-gold-700",
    red: "bg-red-50 text-red-600",
  } as const;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-white px-4 py-3.5 shadow-card">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          tones[tone],
        )}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-display text-lg font-extrabold leading-none text-ink-950">
          {value}
        </p>
        <p className="mt-1 text-[10.5px] font-bold uppercase leading-tight tracking-[0.08em] text-ink-400">
          {label}
        </p>
      </div>
    </div>
  );
}

/**
 * Supplier catalogue view — summary tiles, client-side search/status filter,
 * a desktop table and a mobile card list (same rows, responsive layouts).
 */
export function ProductCatalogue({
  rows,
  supplierName,
}: {
  rows: ProductCatalogueRow[];
  supplierName: string;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusKey>("all");

  const counts = useMemo(() => {
    const c = { all: rows.length, mapped: 0, pending: 0, rejected: 0 };
    for (const r of rows) {
      if (r.review_status in c) c[r.review_status as keyof typeof c] += 1;
    }
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.review_status !== status) return false;
      if (!q) return true;
      const haystack = [
        r.supplier_sku,
        r.supplier_product_name,
        r.supplier_part_number,
        r.products?.name,
        r.products?.part_number,
      ];
      return haystack.some((v) => v && v.toLowerCase().includes(q));
    });
  }, [rows, query, status]);

  const chips: { key: StatusKey; label: string; dot: string }[] = [
    { key: "all", label: "All", dot: NEUTRAL_DOT },
    { key: "mapped", label: "Mapped", dot: STATUS_STYLES.mapped.dot },
    { key: "pending", label: "Pending", dot: STATUS_STYLES.pending.dot },
    { key: "rejected", label: "Rejected", dot: STATUS_STYLES.rejected.dot },
  ];

  const hasFilters = status !== "all" || query.trim().length > 0;

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile
          label="Total SKUs"
          value={counts.all}
          icon={<Boxes className="h-4 w-4" />}
          tone="neutral"
        />
        <StatTile
          label="Mapped"
          value={counts.mapped}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
        <StatTile
          label="Pending review"
          value={counts.pending}
          icon={<Clock className="h-4 w-4" />}
          tone="gold"
        />
        <StatTile
          label="Rejected"
          value={counts.rejected}
          icon={<XCircle className="h-4 w-4" />}
          tone="red"
        />
      </div>

      <Panel
        title={`${supplierName} catalogue`}
        description={`${rows.length} SKU(s). Statuses are set by the procurement team during mapping review.`}
      >
        {rows.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Your supplier SKUs will appear here once the procurement team imports them."
            icon={<Search className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="group"
                aria-label="Filter by status"
                className="flex flex-wrap items-center gap-2"
              >
                {chips.map((chip) => {
                  const active = status === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setStatus(chip.key)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition",
                        active
                          ? "border-brand-800 bg-brand-800 text-white"
                          : "border-border-subtle bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn("h-1.5 w-1.5 rounded-full", chip.dot)}
                      />
                      {chip.label}
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-px text-[10.5px] font-extrabold",
                          active ? "bg-white/20 text-white" : "bg-ink-100 text-ink-500",
                        )}
                      >
                        {counts[chip.key]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search SKU, product, part no…"
                  aria-label="Search products"
                  className="h-10 w-full rounded-lg border border-ink-200 bg-white pl-9 pr-9 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ink-200 bg-white px-6 py-10 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900">
                  No products match
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-500">
                  Nothing in this catalogue matches your current search or status
                  filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatus("all");
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3.5 py-2 text-[12.5px] font-bold text-ink-700 transition hover:bg-ink-50"
                >
                  <X className="h-3.5 w-3.5" /> Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* Desktop: table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                        <th className="pb-3 pr-4 font-bold">Your SKU</th>
                        <th className="pb-3 pr-4 font-bold">Your product</th>
                        <th className="pb-3 pr-4 font-bold">Maps to (Pluck)</th>
                        <th className="pb-3 pr-4 font-bold">Status</th>
                        <th className="pb-3 font-bold">Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((row) => (
                        <tr
                          key={row.id}
                          className="border-b border-border-subtle transition-colors last:border-0 hover:bg-ink-50/70"
                        >
                          <td className="py-3.5 pr-4">
                            <span className="inline-block rounded-md bg-ink-100 px-1.5 py-0.5 font-mono text-[12px] font-bold text-ink-700">
                              {row.supplier_sku}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-ink-900">
                              {row.supplier_product_name}
                            </p>
                            {row.supplier_part_number && (
                              <p className="mt-0.5 font-mono text-[11.5px] text-ink-500">
                                {row.supplier_part_number}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-ink-700">
                            {row.products ? (
                              <span className="flex items-start gap-1.5">
                                <CheckCircle2
                                  aria-hidden
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600"
                                />
                                <span>
                                  <span className="font-semibold text-ink-900">
                                    {row.products.name}
                                  </span>
                                  {row.products.part_number && (
                                    <span className="ml-1.5 font-mono text-[11.5px] text-ink-500">
                                      {row.products.part_number}
                                    </span>
                                  )}
                                </span>
                              </span>
                            ) : (
                              <span className="text-ink-400">not mapped</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4">
                            {statusPill(row.review_status, "table")}
                          </td>
                          <td className="whitespace-nowrap py-3.5 text-ink-500">
                            {formatWhen(row.updated_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile: cards */}
                <div className="space-y-3 md:hidden">
                  {filtered.map((row) => (
                    <article
                      key={row.id}
                      className="rounded-xl border border-border-subtle bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-block rounded-md bg-ink-100 px-1.5 py-0.5 font-mono text-[12px] font-bold text-ink-700">
                          {row.supplier_sku}
                        </span>
                        {statusPill(row.review_status, "card")}
                      </div>
                      <p className="mt-2.5 font-semibold leading-snug text-ink-900">
                        {row.supplier_product_name}
                      </p>
                      {row.supplier_part_number && (
                        <p className="mt-0.5 font-mono text-[11.5px] text-ink-500">
                          {row.supplier_part_number}
                        </p>
                      )}
                      <div className="mt-3 border-t border-border-subtle pt-3">
                        {row.products ? (
                          <p className="flex items-start gap-1.5 text-[12.5px] text-ink-600">
                            <CheckCircle2
                              aria-hidden
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600"
                            />
                            <span>
                              Maps to{" "}
                              <span className="font-semibold text-ink-900">
                                {row.products.name}
                              </span>
                            </span>
                          </p>
                        ) : (
                          <p className="text-[12.5px] font-semibold text-gold-700">
                            Awaiting catalogue match
                          </p>
                        )}
                        <p className="mt-1.5 text-[11.5px] text-ink-400">
                          Updated {formatWhen(row.updated_at)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>

                <p
                  aria-live="polite"
                  className="mt-4 text-[11.5px] font-semibold text-ink-400"
                >
                  Showing {filtered.length} of {rows.length} SKU
                  {rows.length === 1 ? "" : "s"}
                  {hasFilters ? " — filtered" : ""}
                </p>
              </>
            )}
          </>
        )}
      </Panel>
    </>
  );
}
