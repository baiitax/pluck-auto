"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { updateSellingPrice } from "@/app/admin/(panel)/pricing/actions";

/**
 * Inline selling-price editor for one product (pricing.approve). Empty
 * amount clears the price and marks it unavailable — the storefront never
 * shows a price that was not entered here.
 */
export function PriceEditorForm({
  productId,
  initialPrice,
  initialStatus,
}: {
  productId: string;
  initialPrice: number | null;
  initialStatus: string;
}) {
  const [price, setPrice] = useState(initialPrice == null ? "" : String(initialPrice));
  const [priceStatus, setPriceStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("price", price);
    fd.set("priceStatus", priceStatus);
    startTransition(async () => {
      const result = await updateSellingPrice(fd);
      if (result.ok) setDone(true);
      else setError(result.error ?? "The price could not be saved.");
    });
  }

  return (
    <div className="min-w-[300px]">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12.5px] text-ink-400">
            ₦
          </span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Amount"
            aria-label="Price NGN"
            disabled={pending}
            className="h-9 w-full rounded-lg border border-ink-200 bg-white pl-6 pr-2.5 text-[12.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
          />
        </div>
        <select
          value={priceStatus}
          onChange={(e) => setPriceStatus(e.target.value)}
          disabled={pending}
          aria-label="Price status"
          className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="verified">verified</option>
          <option value="unverified">unverified</option>
          <option value="unavailable">unavailable</option>
        </select>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          Save
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-1.5 text-[12px] font-medium text-emerald-700">Price saved.</p>
      )}
    </div>
  );
}
