"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { submitSupplierPrice } from "@/app/admin/(supplier)/supplier/prices/actions";

export type PriceProductOption = { id: string; label: string };

/** Append a cost observation for one of the caller's own products. */
export function PriceSubmitForm({ products }: { products: PriceProductOption[] }) {
  const [productId, setProductId] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending || !productId) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("supplier_product_id", productId);
    fd.set("price_ngn", price);
    startTransition(async () => {
      const result = await submitSupplierPrice(fd);
      if (result.ok) {
        setDone(true);
        setPrice("");
      } else {
        setError(result.error ?? "The price could not be recorded.");
      }
    });
  }

  if (products.length === 0) {
    return (
      <p className="text-[13px] text-ink-500">
        There are no products on your supplier account yet — prices can be submitted once
        procurement imports your SKUs.
      </p>
    );
  }

  const field =
    "h-10 rounded-lg border border-ink-200 bg-white px-3 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            setDone(false);
          }}
          disabled={pending}
          aria-label="Product"
          className={`${field} w-full sm:w-80`}
        >
          <option value="">Choose a product…</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-ink-400">
            ₦
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setDone(false);
            }}
            placeholder="Unit cost"
            aria-label="Price NGN"
            disabled={pending}
            className={`${field} w-36 pl-7`}
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !productId || !price}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-800 px-4 text-[13px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Record price
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" /> Price recorded — it appears in the ledger
          below.
        </p>
      )}
    </div>
  );
}
