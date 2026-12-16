"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Info, Loader2, Tags } from "lucide-react";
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
      <div className="rounded-xl border border-dashed border-ink-200 bg-surface-warm px-4 py-6 text-center">
        <Tags aria-hidden className="mx-auto h-5 w-5 text-ink-400" />
        <p className="mt-2.5 font-display text-[13px] font-extrabold text-ink-800">
          No products yet
        </p>
        <p className="mx-auto mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-ink-500">
          There are no products on your supplier account yet — prices can be
          submitted once procurement imports your SKUs.
        </p>
      </div>
    );
  }

  const field =
    "h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-[13.5px] text-ink-800 placeholder:text-ink-400 transition focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50";
  const labelCls = "block text-[12px] font-bold uppercase tracking-wider text-ink-500";

  return (
    <div>
      <div className="space-y-4">
        <div>
          <label htmlFor="price-product" className={labelCls}>
            Product
          </label>
          <select
            id="price-product"
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setDone(false);
            }}
            disabled={pending}
            aria-label="Product"
            className={`${field} mt-1.5`}
          >
            <option value="">Choose a product…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="price-amount" className={labelCls}>
            Unit cost (NGN)
          </label>
          <div className="relative mt-1.5">
            <span
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] font-bold text-ink-400"
            >
              ₦
            </span>
            <input
              id="price-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setDone(false);
              }}
              placeholder="0.00"
              aria-label="Price NGN"
              disabled={pending}
              className={`${field} pl-7 font-semibold`}
            />
          </div>
          <p className="mt-1.5 text-[11.5px] leading-snug text-ink-400">
            Must be greater than ₦0. Recorded in Nigerian Naira.
          </p>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={pending || !productId || !price}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-4 text-[13.5px] font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
          ) : (
            <Tags aria-hidden className="h-4 w-4" />
          )}
          Record price
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12.5px] font-semibold text-red-700"
        >
          {error}
        </p>
      )}
      {done && !error && (
        <p
          role="status"
          className="mt-3 flex items-start gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2.5 text-[12.5px] font-semibold text-brand-700"
        >
          <CheckCircle2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Price recorded — it appears in the ledger.
        </p>
      )}

      <p className="mt-4 flex items-start gap-1.5 border-t border-border-subtle pt-3.5 text-[11.5px] leading-relaxed text-ink-400">
        <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Observations are append-only and audited — every entry stays in the
        ledger for the procurement team.
      </p>
    </div>
  );
}
