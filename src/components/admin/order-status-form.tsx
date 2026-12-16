"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { updateOrderStatus } from "@/app/admin/(panel)/orders/actions";

export type StatusOption = { value: string; label: string };

/**
 * Status transition controls for one order row. The server action (and the
 * database guard trigger behind it) independently reject transitions
 * outside the approved workflow, so this select only ever offers legal
 * moves for the order's current status.
 */
export function OrderStatusForm({
  orderId,
  from,
  options,
}: {
  orderId: string;
  from: string;
  options: StatusOption[];
}) {
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (options.length === 0) {
    return <span className="text-[12px] text-ink-400">Terminal state</span>;
  }

  function submit() {
    if (pending || !to) return;
    setError(null);
    setDone(null);
    const fd = new FormData();
    fd.set("orderId", orderId);
    fd.set("from", from);
    fd.set("to", to);
    startTransition(async () => {
      const result = await updateOrderStatus(fd);
      if (result.ok) {
        setDone(`Updated to ${result.status?.replace(/_/g, " ")}`);
        setTo("");
      } else {
        setError(result.error ?? "The status could not be updated.");
      }
    });
  }

  return (
    <div className="min-w-[230px]">
      <div className="flex gap-2">
        <select
          value={to}
          onChange={(e) => setTo(e.target.value)}
          disabled={pending}
          aria-label="New status"
          className="h-9 flex-1 rounded-lg border border-ink-200 bg-white px-2.5 text-[12.5px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">Set status…</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !to}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
          Update
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
          <RefreshCw className="h-3 w-3" /> {done}
        </p>
      )}
    </div>
  );
}
