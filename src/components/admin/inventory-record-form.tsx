"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { recordInventory } from "@/app/admin/(panel)/inventory/actions";

const STATUSES = [
  "in_stock",
  "low_stock",
  "on_request",
  "out_of_stock",
  "unknown",
] as const;

export type ProductOption = { id: string; name: string };

/** Create the first balance record for a product that has none. */
export function InventoryRecordForm({ products }: { products: ProductOption[] }) {
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [status, setStatus] = useState<string>("in_stock");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending || !productId) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("quantity", quantity);
    fd.set("status", status);
    startTransition(async () => {
      const result = await recordInventory(fd);
      if (result.ok) {
        setDone(true);
        setProductId("");
        setQuantity("");
      } else {
        setError(result.error ?? "The balance could not be recorded.");
      }
    });
  }

  if (products.length === 0) {
    return (
      <p className="text-[13px] text-ink-500">
        Every catalogue product already has a balance record.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          disabled={pending}
          aria-label="Product"
          className="h-9 w-64 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">Select product…</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qty (blank = unknown)"
          aria-label="Quantity"
          disabled={pending}
          className="h-9 w-44 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={pending}
          aria-label="Status"
          className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !productId}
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
        <p className="mt-2 text-[12px] font-medium text-emerald-700">Balance recorded.</p>
      )}
    </div>
  );
}
