"use client";

import { Button } from "@/components/ui/button";
import { categories, brands, vehicleMakes } from "@/data/catalogue";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Reads and mutates the URL as the single source of truth for filters. */
function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setParams = (mutate: (p: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    if (resetPage) next.delete("page");
    router.push(`${pathname}${next.toString() ? `?${next.toString()}` : ""}`, { scroll: false });
  };

  const toggle = (key: string, value: string) =>
    setParams((p) => {
      if (p.get(key) === value) p.delete(key);
      else p.set(key, value);
    });

  return { params, setParams, toggle };
}

function FilterGroup({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border-subtle py-4 first:pt-0 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-[13px] font-bold uppercase tracking-wider text-ink-700">{title}</span>
        <ChevronDown className={cn("h-4 w-4 text-ink-400 transition", open && "rotate-180")} />
      </button>
      {open && <div className="mt-3 space-y-1.5">{children}</div>}
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onClick,
  count,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="checkbox"
      aria-checked={checked}
      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13.5px] text-ink-700 transition hover:bg-ink-50"
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
          checked ? "border-brand-700 bg-brand-700" : "border-ink-300 bg-white",
        )}
      >
        {checked && (
          <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="none" stroke="white" strokeWidth="2">
            <path d="M1.5 5.2 4 7.5 8.5 2.5" />
          </svg>
        )}
      </span>
      <span className="flex-1">{label}</span>
      {typeof count === "number" && <span className="text-xs text-ink-400">{count}</span>}
    </button>
  );
}

function FilterBody() {
  const { params, toggle, setParams } = useUrlState();

  return (
    <div className="space-y-0">
      <FilterGroup title="Category">
        {categories.map((c) => (
          <CheckRow
            key={c.slug}
            label={c.name}
            checked={params.get("category") === c.slug}
            onClick={() => toggle("category", c.slug)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Vehicle make">
        {vehicleMakes.map((m) => (
          <CheckRow
            key={m.slug}
            label={m.name}
            checked={params.get("make") === m.slug}
            onClick={() => toggle("make", m.slug)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Product brand">
        {brands.map((b) => (
          <CheckRow
            key={b.slug}
            label={b.name}
            checked={params.get("brand") === b.slug}
            onClick={() => toggle("brand", b.slug)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Availability" defaultOpen>
        {[
          ["in_stock", "In stock"],
          ["on_request", "On request"],
          ["unknown", "Availability pending"],
        ].map(([value, label]) => (
          <CheckRow
            key={value}
            label={label}
            checked={params.get("availability") === value}
            onClick={() => toggle("availability", value)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Price (verified only)">
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min ₦"
            aria-label="Minimum price"
            defaultValue={params.get("min") ?? ""}
            onBlur={(e) => setParams((p) => (e.target.value ? p.set("min", e.target.value) : p.delete("min")))}
            className="h-9 w-full rounded-lg border border-ink-200 px-2.5 text-sm focus:border-gold-500 focus:outline-none"
          />
          <span className="text-ink-300">–</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max ₦"
            aria-label="Maximum price"
            defaultValue={params.get("max") ?? ""}
            onBlur={(e) => setParams((p) => (e.target.value ? p.set("max", e.target.value) : p.delete("max")))}
            className="h-9 w-full rounded-lg border border-ink-200 px-2.5 text-sm focus:border-gold-500 focus:outline-none"
          />
        </div>
        <p className="pt-1.5 text-[11px] leading-snug text-ink-400">
          Only products with supplier-verified pricing appear when a price filter is set.
        </p>
      </FilterGroup>

      <div className="pt-4">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setParams(() => {})}
        >
          Reset all filters
        </Button>
      </div>
    </div>
  );
}

const availabilityOptions: [string, string][] = [
  ["in_stock", "In stock"],
  ["on_request", "On request"],
  ["unknown", "Pending"],
];

const sortOptions: [string, string][] = [
  ["relevance", "Relevance"],
  ["newest", "Newest first"],
  ["name-asc", "Name A–Z"],
  ["name-desc", "Name Z–A"],
];

export function ActiveFilters() {
  const { params, setParams } = useUrlState();
  const entries: [string, string][] = [];
  const label = (key: string, value: string) => {
    if (key === "category") return categories.find((c) => c.slug === value)?.name ?? value;
    if (key === "brand") return brands.find((b) => b.slug === value)?.name ?? value;
    if (key === "make") return vehicleMakes.find((m) => m.slug === value)?.name ?? value;
    if (key === "q") return `“${value}”`;
    if (key === "availability") return availabilityOptions.find(([v]) => v === value)?.[1] ?? value;
    if (key === "min") return `Min ₦${value}`;
    if (key === "max") return `Max ₦${value}`;
    return value;
  };
  params.forEach((value, key) => {
    if (["sort", "page"].includes(key)) return;
    entries.push([key, label(key, value)]);
  });

  if (entries.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {entries.map(([key, value]) => (
        <button
          key={`${key}-${value}`}
          type="button"
          onClick={() => setParams((p) => p.delete(key))}
          className="group inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-[12px] font-semibold text-brand-800 transition hover:border-brand-400"
        >
          {value}
          <X className="h-3 w-3 text-brand-500 group-hover:text-brand-800" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => setParams(() => {})}
        className="text-[12px] font-bold text-ink-500 underline-offset-2 hover:text-ink-800 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

export function SortSelect() {
  const { params, setParams } = useUrlState();
  const value = params.get("sort") ?? "relevance";
  return (
    <label className="relative">
      <span className="sr-only">Sort products</span>
      <select
        value={value}
        onChange={(e) => setParams((p) => p.set("sort", e.target.value))}
        className="h-10 appearance-none rounded-full border border-ink-200 bg-white pl-4 pr-9 text-[13px] font-semibold text-ink-700 transition hover:border-ink-400 focus:border-gold-500 focus:outline-none"
      >
        {sortOptions.map(([v, l]) => (
          <option key={v} value={v}>
            Sort: {l}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    </label>
  );
}

export function AvailabilityFilterPills() {
  const { params, toggle } = useUrlState();
  return (
    <div className="flex gap-1.5">
      {availabilityOptions.map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => toggle("availability", value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition",
            params.get("availability") === value
              ? "border-brand-700 bg-brand-800 text-white"
              : "border-ink-200 bg-white text-ink-600 hover:border-ink-400",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Desktop sidebar + mobile drawer trigger. */
export function CatalogueFilters() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { params } = useUrlState();
  const activeCount = [...params.keys()].filter((k) => !["sort", "page", "q"].includes(k)).length;

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <>
      <aside className="sticky top-28 hidden max-h-[calc(100vh-8rem)] overflow-y-auto pr-1 lg:block">
        <div className="mb-3 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-brand-700" />
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-ink-800">
            Filters
          </h2>
        </div>
        <FilterBody />
      </aside>

      <div className="sticky top-16 z-30 -mx-4 mb-4 flex items-center gap-2 border-b border-border-subtle bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 text-[13px] font-bold text-ink-800"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-[10px] font-extrabold text-ink-950">
              {activeCount}
            </span>
          )}
        </button>
        <div className="ml-auto">
          <SortSelect />
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[86] bg-ink-950/55 lg:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 330, damping: 34 }}
              className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-6 pt-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink-200" />
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold text-ink-950">Filters</h2>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-2 text-ink-500 hover:bg-ink-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <FilterBody />
              <Button className="mt-4 w-full" size="lg" onClick={() => setDrawerOpen(false)}>
                Show results
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
