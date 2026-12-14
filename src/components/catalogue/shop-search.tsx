"use client";

import { useDebounce } from "@/hooks/use-utils";
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Debounced search box that syncs the `q` URL parameter. */
export function ShopSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [value, setValue] = useState(initial);
  const debounced = useDebounce(value, 300);
  const lastPushed = useRef(initial);

  useEffect(() => {
    setValue(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get("q")]);

  useEffect(() => {
    if (debounced === lastPushed.current) return;
    lastPushed.current = debounced;
    const next = new URLSearchParams(params.toString());
    if (debounced.trim()) next.set("q", debounced.trim());
    else next.delete("q");
    next.delete("page");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="relative flex h-11 w-full items-center gap-2.5 rounded-full border border-ink-200 bg-white px-4 transition focus-within:border-gold-500 focus-within:ring-4 focus-within:ring-gold-400/15">
      <Search className="h-4.5 w-4.5 shrink-0 text-brand-700" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search products or part numbers…"
        aria-label="Search catalogue"
        className="min-w-0 flex-1 bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setValue("");
          }}
          className="text-ink-400 hover:text-ink-700"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
