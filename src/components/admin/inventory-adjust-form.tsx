"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { adjustInventory } from "@/app/admin/(panel)/inventory/actions";

const STATUSES = [
  "in_stock",
  "low_stock",
  "on_request",
  "out_of_stock",
  "unknown",
] as const;

/** Quantity + status editor for one existing inventory balance. */
export function InventoryAdjustForm({
  balanceId,
  initialQuantity,
  initialStatus,
}: {
  balanceId: string;
  initialQuantity: number | null;
  initialStatus: string;
}) {
  const [quantity, setQuantity] = useState(initialQuantity == null ? "" : String(initialQuantity));
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("balanceId", balanceId);
    fd.set("quantity", quantity);
    fd.set("status", status);
    startTransition(async () => {
      const result = await adjustInventory(fd);
      if (result.ok) setDone(true);
      else setError(result.error ?? "The adjustment could not be saved.");
    });
  }

  return (
    <div className="min-w-[260px]">
      <div className="flex gap-2">
        <input
          type="number"
          min={0}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qty"
          aria-label="Quantity"
          disabled={pending}
          className="h-9 w-20 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={pending}
          aria-label="Status"
          className="h-9 flex-1 rounded-lg border border-ink-200 bg-white px-2 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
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
          disabled={pending}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-1.5 text-[12px] font-medium text-emerald-700">Balance updated.</p>
      )}
    </div>
  );
}
