"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { decideBuyer } from "@/app/admin/(panel)/buyers/actions";

/**
 * Approve / reject controls for one pending buyer row. The server action runs
 * under the staff session; RLS + the verification guard trigger (migration
 * 0007) independently enforce buyers.verify even if this UI were bypassed.
 */
export function BuyerDecisionForm({ profileId }: { profileId: string }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(intent: "verify" | "reject") {
    if (pending) return;
    setError(null);
    const fd = new FormData();
    fd.set("profileId", profileId);
    fd.set("intent", intent);
    fd.set("note", note);
    startTransition(async () => {
      const result = await decideBuyer(fd);
      if (!result.ok) setError(result.error ?? "The decision could not be saved.");
    });
  }

  return (
    <div className="min-w-[240px]">
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note to buyer (optional)"
        maxLength={500}
        disabled={pending}
        className="mb-2 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-[12.5px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => submit("verify")}
          disabled={pending}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 text-[12.5px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          Approve
        </button>
        <button
          type="button"
          onClick={() => submit("reject")}
          disabled={pending}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3 text-[12.5px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
        >
          <XCircle className="h-3.5 w-3.5" /> Reject
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
