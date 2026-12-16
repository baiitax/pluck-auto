"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Link2, XCircle } from "lucide-react";
import { decideSupplierMapping } from "@/app/admin/(panel)/suppliers/actions";

export type ProductOption = { id: string; name: string };

/**
 * Map / reject controls for one pending supplier SKU. The server action
 * runs under the staff session; the supplier_products_update RLS policy
 * (migration 0008) independently enforces suppliers.write even if this UI
 * were bypassed.
 */
export function MappingDecisionForm({ mappingId, products }: { mappingId: string; products: ProductOption[] }) {
  const [productId, setProductId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(intent: "map" | "reject") {
    if (pending) return;
    setError(null);
    const fd = new FormData();
    fd.set("mappingId", mappingId);
    fd.set("intent", intent);
    fd.set("productId", productId);
    startTransition(async () => {
      const result = await decideSupplierMapping(fd);
      if (!result.ok) setError(result.error ?? "The decision could not be saved.");
    });
  }

  return (
    <div className="min-w-[290px]">
      <div className="flex gap-2">
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          disabled={pending}
          aria-label="Canonical product"
          className="h-9 flex-1 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">Link to product…</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => submit("map")}
          disabled={pending || !productId}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
          Map
        </button>
        <button
          type="button"
          onClick={() => submit("reject")}
          disabled={pending}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3 text-[12.5px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
          title="Reject this supplier SKU"
        >
          <XCircle className="h-3.5 w-3.5" /> Reject
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
      {!error && (
        <p className="mt-1.5 text-[11.5px] text-ink-400">
          <CheckCircle2 className="mr-1 inline h-3 w-3" />
          Decisions are final — rejected SKUs can be re-imported later.
        </p>
      )}
    </div>
  );
}
