"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  addSupplierProduct,
  deleteSupplierProduct,
  updateSupplierProduct,
} from "@/app/admin/(supplier)/supplier/products/actions";
import { EmptyState } from "@/components/admin/data-states";
import { ExportCsvButton } from "@/components/admin/export-csv";
import { Panel } from "@/components/admin/panels";
import { cn } from "@/lib/utils";

export type ProductCatalogueRow = {
  id: string;
  supplier_sku: string;
  supplier_product_name: string;
  supplier_part_number: string | null;
  review_status: string;
  updated_at: string;
  canonical_product_id: string | null;
  products: { name: string; part_number: string | null } | null;
};

export type CatalogueOption = {
  id: string;
  name: string;
  part_number: string | null;
};

type StatusKey = "all" | "mapped" | "pending" | "rejected";

const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  mapped: { pill: "border-brand-200 bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  pending: { pill: "border-gold-200 bg-gold-50 text-gold-800", dot: "bg-gold-500" },
  rejected: { pill: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-500" },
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
  const pill = style?.pill ?? NEUTRAL_PILL;
  const dot = style?.dot ?? NEUTRAL_DOT;
  const label =
    variant === "card" ? status.charAt(0).toUpperCase() + status.slice(1) : status;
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

/** Maps-to cell: approved link, supplier suggestion, or honest empty. */
function MapsToCell({ row }: { row: ProductCatalogueRow }) {
  if (row.products) {
    const approved = row.review_status === "mapped";
    return (
      <span className="flex items-start gap-1.5">
        {approved ? (
          <CheckCircle2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
        ) : (
          <Link2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
        )}
        <span>
          <span className="font-semibold text-ink-900">{row.products.name}</span>
          {row.products.part_number && (
            <span className="ml-1.5 font-mono text-[11.5px] text-ink-500">
              {row.products.part_number}
            </span>
          )}
          {!approved && (
            <span className="ml-1.5 rounded bg-gold-50 px-1 py-px text-[10px] font-bold uppercase tracking-wide text-gold-700 ring-1 ring-gold-200">
              suggested
            </span>
          )}
        </span>
      </span>
    );
  }
  return <span className="text-ink-400">not mapped</span>;
}

/** Searchable single-select over the Pluck catalogue (mapping suggestion). */
function SuggestionPicker({
  catalogue,
  value,
  onChange,
  disabled,
}: {
  catalogue: CatalogueOption[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const selected = catalogue.find((c) => c.id === value) ?? null;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? catalogue.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.part_number ?? "").toLowerCase().includes(q),
        )
      : catalogue;
    return list.slice(0, 8);
  }, [catalogue, query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
        />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="suggestion-list"
          aria-label="Suggest Pluck product"
          placeholder={selected ? selected.name : "Search Pluck products…"}
          value={query}
          disabled={disabled}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          className="h-11 w-full rounded-lg border border-ink-200 bg-white pl-9 pr-3 text-[13.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50"
        />
      </div>
      {open && (
        <div
          id="suggestion-list"
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border-subtle bg-white shadow-pop"
        >
          <button
            type="button"
            onClick={() => {
              onChange("");
              setQuery("");
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] font-semibold text-ink-500 transition hover:bg-ink-50"
          >
            <X aria-hidden className="h-3.5 w-3.5" /> No suggestion
          </button>
          {matches.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onChange(c.id);
                setQuery("");
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-3 border-t border-border-subtle px-3 py-2.5 text-left text-[13px] transition hover:bg-ink-50"
            >
              <span className="truncate font-semibold text-ink-900">{c.name}</span>
              {c.part_number && (
                <span className="shrink-0 font-mono text-[11px] text-ink-400">
                  {c.part_number}
                </span>
              )}
            </button>
          ))}
          {matches.length === 0 && (
            <p className="px-3 py-3 text-[12.5px] text-ink-400">No catalogue matches.</p>
          )}
        </div>
      )}
      {selected && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-700">
          <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
          Suggested: {selected.name}
        </p>
      )}
    </div>
  );
}

type ModalMode = { kind: "add" } | { kind: "edit"; row: ProductCatalogueRow };

const FIELD =
  "h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-[13.5px] text-ink-800 placeholder:text-ink-400 transition focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50";
const LABEL = "block text-[12px] font-bold uppercase tracking-wider text-ink-500";

export function ProductCatalogue({
  rows,
  supplierName,
  catalogue,
}: {
  rows: ProductCatalogueRow[];
  supplierName: string;
  catalogue: CatalogueOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusKey>("all");
  const [modal, setModal] = useState<ModalMode | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProductCatalogueRow | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [part, setPart] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [pending, startTransition] = useTransition();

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

  function openAdd() {
    setSku("");
    setName("");
    setPart("");
    setSuggestion("");
    setModalError(null);
    setModal({ kind: "add" });
  }

  function openEdit(row: ProductCatalogueRow) {
    setSku(row.supplier_sku);
    setName(row.supplier_product_name);
    setPart(row.supplier_part_number ?? "");
    setSuggestion(row.canonical_product_id ?? "");
    setModalError(null);
    setModal({ kind: "edit", row });
  }

  function submitModal() {
    if (pending) return;
    const fd = new FormData();
    fd.set("supplier_sku", sku);
    fd.set("supplier_product_name", name);
    fd.set("supplier_part_number", part);
    fd.set("canonical_product_id", suggestion);
    const isEdit = modal?.kind === "edit";
    if (isEdit && modal.kind === "edit") fd.set("id", modal.row.id);
    startTransition(async () => {
      const result = isEdit
        ? await updateSupplierProduct(fd)
        : await addSupplierProduct(fd);
      if (result.ok) {
        setModal(null);
        router.refresh();
      } else {
        setModalError(result.error ?? "Something went wrong.");
      }
    });
  }

  function confirmDelete() {
    if (pending || !pendingDelete) return;
    const fd = new FormData();
    fd.set("id", pendingDelete.id);
    startTransition(async () => {
      const result = await deleteSupplierProduct(fd);
      if (result.ok) {
        setPendingDelete(null);
        router.refresh();
      } else {
        setModalError(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Total SKUs" value={counts.all} icon={<Boxes className="h-4 w-4" />} tone="neutral" />
        <StatTile label="Mapped" value={counts.mapped} icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
        <StatTile label="Pending review" value={counts.pending} icon={<Clock className="h-4 w-4" />} tone="gold" />
        <StatTile label="Rejected" value={counts.rejected} icon={<XCircle className="h-4 w-4" />} tone="red" />
      </div>

      <Panel
        title={`${supplierName} catalogue`}
        description={`${rows.length} SKU(s). Statuses are set by the procurement team during mapping review.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ExportCsvButton
              rows={rows}
              filename={`${supplierName.toLowerCase().replace(/\s+/g, "-")}-catalogue.csv`}
              columns={[
                { header: "SKU", value: (r) => r.supplier_sku },
                { header: "Product", value: (r) => r.supplier_product_name },
                { header: "Part number", value: (r) => r.supplier_part_number ?? "" },
                {
                  header: "Maps to (Pluck)",
                  value: (r) => r.products?.name ?? "not mapped",
                },
                { header: "Status", value: (r) => r.review_status },
                { header: "Updated", value: (r) => formatWhen(r.updated_at) },
              ]}
            />
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-800 px-3.5 text-[12.5px] font-bold text-white transition hover:bg-brand-700"
            >
              <Plus aria-hidden className="h-4 w-4" />
              Add product
            </button>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Add your first SKU to start building your catalogue — procurement reviews every row."
            icon={<Boxes className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div role="group" aria-label="Filter by status" className="flex flex-wrap items-center gap-2">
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
                      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", chip.dot)} />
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
                  Nothing in this catalogue matches your current search or status filter.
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
                  <table className="w-full min-w-[820px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                        <th className="pb-3 pr-4 font-bold">Your SKU</th>
                        <th className="pb-3 pr-4 font-bold">Your product</th>
                        <th className="pb-3 pr-4 font-bold">Maps to (Pluck)</th>
                        <th className="pb-3 pr-4 font-bold">Status</th>
                        <th className="pb-3 pr-4 font-bold">Updated</th>
                        <th className="pb-3 text-right font-bold">Actions</th>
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
                            <MapsToCell row={row} />
                          </td>
                          <td className="py-3.5 pr-4">{statusPill(row.review_status, "table")}</td>
                          <td className="whitespace-nowrap py-3.5 text-ink-500">
                            {formatWhen(row.updated_at)}
                          </td>
                          <td className="py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(row)}
                                aria-label={`Edit ${row.supplier_sku}`}
                                title="Edit"
                                className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                              >
                                <Pencil aria-hidden className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setModalError(null);
                                  setPendingDelete(row);
                                }}
                                aria-label={`Delete ${row.supplier_sku}`}
                                title="Delete"
                                className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 aria-hidden className="h-3.5 w-3.5" />
                              </button>
                            </div>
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
                            {row.review_status === "mapped" ? (
                              <CheckCircle2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                            ) : (
                              <Link2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
                            )}
                            <span>
                              Maps to{" "}
                              <span className="font-semibold text-ink-900">
                                {row.products.name}
                              </span>
                              {row.review_status !== "mapped" && (
                                <span className="ml-1 rounded bg-gold-50 px-1 py-px text-[10px] font-bold uppercase tracking-wide text-gold-700 ring-1 ring-gold-200">
                                  suggested
                                </span>
                              )}
                            </span>
                          </p>
                        ) : (
                          <p className="text-[12.5px] font-semibold text-gold-700">
                            Awaiting catalogue match
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <span className="text-[11.5px] text-ink-400">
                            Updated {formatWhen(row.updated_at)}
                          </span>
                          <span className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(row)}
                              aria-label={`Edit ${row.supplier_sku}`}
                              className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                            >
                              <Pencil aria-hidden className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setPendingDelete(row);
                              }}
                              aria-label={`Delete ${row.supplier_sku}`}
                              className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 aria-hidden className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <p aria-live="polite" className="mt-4 text-[11.5px] font-semibold text-ink-400">
                  Showing {filtered.length} of {rows.length} SKU
                  {rows.length === 1 ? "" : "s"}
                  {hasFilters ? " — filtered" : ""}
                </p>
              </>
            )}
          </>
        )}
      </Panel>

      {/* Add / edit modal */}
      {modal && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink-950/60 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-subtle bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
              <div>
                <h2
                  id="product-modal-title"
                  className="font-display text-[15px] font-extrabold text-ink-950"
                >
                  {modal.kind === "add" ? "Add product" : "Edit product"}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-ink-500">
                  {modal.kind === "add"
                    ? "New rows enter review as pending — procurement approves mappings."
                    : "Identity fields and your pending mapping suggestion can be changed."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-5">
              <div>
                <label htmlFor="pr-sku" className={LABEL}>
                  Your SKU
                </label>
                <input
                  id="pr-sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  disabled={pending}
                  placeholder="e.g. JAC-S5-TIMING-01"
                  className={`${FIELD} mt-1.5 font-mono`}
                />
              </div>
              <div>
                <label htmlFor="pr-name" className={LABEL}>
                  Product name
                </label>
                <input
                  id="pr-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={pending}
                  placeholder="e.g. JAC S5 2.0T Timing Kit"
                  className={`${FIELD} mt-1.5`}
                />
              </div>
              <div>
                <label htmlFor="pr-part" className={LABEL}>
                  Part number <span className="font-normal normal-case text-ink-400">(optional)</span>
                </label>
                <input
                  id="pr-part"
                  value={part}
                  onChange={(e) => setPart(e.target.value)}
                  disabled={pending}
                  placeholder="e.g. 1004011GD030"
                  className={`${FIELD} mt-1.5 font-mono`}
                />
              </div>
              <div>
                <label htmlFor="pr-suggestion" className={LABEL}>
                  Suggest Pluck product{" "}
                  <span className="font-normal normal-case text-ink-400">(optional)</span>
                </label>
                <div className="mt-1.5">
                  <SuggestionPicker
                    catalogue={catalogue}
                    value={suggestion}
                    onChange={setSuggestion}
                    disabled={pending}
                  />
                </div>
                <p className="mt-1.5 text-[11.5px] leading-snug text-ink-400">
                  Procurement approves or rejects every suggestion — this does not
                  publish anything by itself.
                </p>
              </div>

              {modalError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12.5px] font-semibold text-red-700"
                >
                  {modalError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle px-5 py-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={pending}
                className="h-10 rounded-lg border border-ink-200 bg-white px-4 text-[13px] font-bold text-ink-700 transition hover:bg-ink-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitModal}
                disabled={pending || !sku.trim() || !name.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-800 px-4 text-[13px] font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {modal.kind === "add" ? "Add to catalogue" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink-950/60 p-4 sm:items-center">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="w-full max-w-md rounded-2xl border border-border-subtle bg-white shadow-2xl"
          >
            <div className="px-5 pt-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
                <AlertTriangle aria-hidden className="h-5 w-5 text-red-600" />
              </span>
              <h2
                id="delete-modal-title"
                className="mt-3 font-display text-[15px] font-extrabold text-ink-950"
              >
                Delete {pendingDelete.supplier_sku}?
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
                “{pendingDelete.supplier_product_name}” will be removed from your
                catalogue. Products with recorded prices are protected — the cost
                ledger is append-only.
              </p>
              {modalError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12.5px] font-semibold text-red-700"
                >
                  {modalError}
                </p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2.5 border-t border-border-subtle px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setPendingDelete(null);
                  setModalError(null);
                }}
                disabled={pending}
                className="h-10 rounded-lg border border-ink-200 bg-white px-4 text-[13px] font-bold text-ink-700 transition hover:bg-ink-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={pending}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-[13px] font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 aria-hidden className="h-3.5 w-3.5" />
                {pending ? "Deleting…" : "Delete product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
