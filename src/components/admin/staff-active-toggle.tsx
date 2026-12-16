"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toggleStaffActive } from "@/app/admin/(panel)/staff/actions";

/** Activate / deactivate a staff account (staff.manage server-side). */
export function StaffActiveToggle({
  staffId,
  isActive,
}: {
  staffId: string;
  isActive: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    setError(null);
    const fd = new FormData();
    fd.set("id", staffId);
    fd.set("next", isActive ? "inactive" : "active");
    startTransition(async () => {
      const result = await toggleStaffActive(fd);
      if (!result.ok) setError(result.error ?? "Could not update status.");
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold transition ${
          isActive
            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border border-ink-200 bg-ink-50 text-ink-500 hover:bg-ink-100"
        } disabled:opacity-60`}
      >
        {pending && <Loader2 className="h-3 w-3 animate-spin" />}
        {isActive ? "Active" : "Inactive"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
