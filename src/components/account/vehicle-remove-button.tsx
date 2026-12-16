"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { removeVehicle } from "@/app/(storefront)/account/vehicles/actions";

/** Delete control for one garage vehicle (own row only — enforced by RLS). */
export function VehicleRemoveButton({ vehicleId }: { vehicleId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    if (!window.confirm("Remove this vehicle from your garage?")) return;
    setError(null);
    const fd = new FormData();
    fd.set("id", vehicleId);
    startTransition(async () => {
      const result = await removeVehicle(fd);
      if (!result.ok) setError(result.error ?? "Could not remove the vehicle.");
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={submit}
        disabled={pending}
        aria-label="Remove vehicle"
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 text-[12px] font-semibold text-ink-600 transition hover:border-red-300 hover:text-red-600 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        Remove
      </button>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
