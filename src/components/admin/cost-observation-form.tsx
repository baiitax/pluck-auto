"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { recordCostObservation } from "@/app/admin/(panel)/pricing/actions";

export type SkuOption = { id: string; label: string };

/** Append one supplier cost observation to the internal ledger. */
export function CostObservationForm({ skus }: { skus: SkuOption[] }) {
  const [supplierProductId, setSupplierProductId] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending || !supplierProductId) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("supplierProductId", supplierProductId);
    fd.set("price", price);
    startTransition(async () => {
      const result = await recordCostObservation(fd);
      if (result.ok) {
        setDone(true);
        setPrice("");
      } else {
        setError(result.error ?? "The observation could not be saved.");
      }
    });
  }

  if (skus.length === 0) {
    return <p className="text-[13px] text-ink-500">No supplier SKUs are imported yet.</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select
          value={supplierProductId}
          onChange={(e) => setSupplierProductId(e.target.value)}
          disabled={pending}
          aria-label="Supplier SKU"
          className="h-9 w-72 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">Select supplier SKU…</option>
          {skus.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12.5px] text-ink-400">
            ₦
          </span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Observed cost"
            aria-label="Cost NGN"
            disabled={pending}
            className="h-9 w-40 rounded-lg border border-ink-200 bg-white pl-6 pr-2.5 text-[12.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !supplierProductId}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-4 text-[12.5px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Record
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-2 text-[12px] font-medium text-emerald-700">Cost observation recorded.</p>
      )}
    </div>
  );
}
