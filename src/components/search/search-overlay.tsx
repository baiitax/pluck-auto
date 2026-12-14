"use client";

import { Badge } from "@/components/ui/badge";
import {
  clearSearchHistory,
  getSearchHistory,
  getSuggestions,
  pushSearchHistory,
  type Suggestion,
} from "@/lib/search";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, FileSearch, Search, TrendingUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDebounce } from "@/hooks/use-utils";

/**
 * Mobile-friendly search overlay: debounced suggestions, search history,
 * exact part-number matches first, honest empty states (never fabricated).
 */
export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const debounced = useDebounce(query, 220);

  useEffect(() => {
    if (open) {
      setHistory(getSearchHistory());
      const t = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
    setQuery("");
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const suggestions = useMemo<Suggestion[]>(
    () => (debounced.trim() ? getSuggestions(debounced, 8) : []),
    [debounced],
  );

  const submit = (value: string) => {
    const v = value.trim();
    if (!v) return;
    pushSearchHistory(v);
    onClose();
    router.push(`/shop?q=${encodeURIComponent(v)}`);
  };

  const navigate = (s: Suggestion) => {
    if (s.type === "query") submit(s.label);
    else {
      pushSearchHistory(debounced.trim() || s.label);
      onClose();
      router.push(s.href);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[80] flex items-start justify-center bg-ink-950/60 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Search products"
        >
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(query);
              }}
              className="flex items-center gap-3 border-b border-border-subtle px-4"
            >
              <Search className="h-5 w-5 shrink-0 text-brand-700" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search part number, product or vehicle — e.g. 1004011GD030"
                aria-label="Search products"
                className="h-14 flex-1 bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {!debounced.trim() && history.length > 0 && (
                <div className="mb-2">
                  <div className="flex items-center justify-between px-2.5 pb-1 pt-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      Recent searches
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearSearchHistory();
                        setHistory([]);
                      }}
                      className="text-[11px] font-semibold text-brand-700 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  {history.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => submit(h)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-ink-700 transition hover:bg-brand-50"
                    >
                      <Clock className="h-4 w-4 text-ink-400" />
                      {h}
                    </button>
                  ))}
                </div>
              )}

              {!debounced.trim() && (
                <div className="px-3 py-4">
                  <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                    <TrendingUp className="h-3.5 w-3.5" /> Try searching
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["1004011GD030", "E4G16-1003010", "484J-1005011", "Chery Tiggo", "JAC S5"].map(
                      (term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => submit(term)}
                          className="rounded-full border border-ink-200 bg-ink-50 px-3 py-1.5 font-mono text-xs text-ink-700 transition hover:border-brand-400 hover:bg-brand-50"
                        >
                          {term}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}

              {debounced.trim() && suggestions.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <FileSearch className="mx-auto mb-3 h-8 w-8 text-ink-300" />
                  <p className="text-sm font-semibold text-ink-800">
                    No matching records for “{debounced.trim()}”
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-500">
                    We only show results that exist in our catalogue. Try a part number, or
                    request help finding the part.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const q = debounced.trim();
                      onClose();
                      router.push(`/contact#verification?part=${encodeURIComponent(q)}`);
                    }}
                    className="mt-4 rounded-full bg-brand-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    Request help finding this part
                  </button>
                </div>
              )}

              {suggestions.map((s, i) => (
                <button
                  key={`${s.type}-${i}-${s.label}`}
                  type="button"
                  onClick={() => navigate(s)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-brand-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    {s.type === "product" ? <Search className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">{s.label}</span>
                    {s.type === "product" && s.sublabel && (
                      <span className="block truncate font-mono text-xs text-ink-500">{s.sublabel}</span>
                    )}
                  </span>
                  {s.type === "product" && (
                    <Badge tone="green" className="shrink-0">
                      Product
                    </Badge>
                  )}
                </button>
              ))}
            </div>

            <div className="border-t border-border-subtle bg-surface px-4 py-2.5 text-center text-[11px] text-ink-400">
              Press <kbd className="rounded border border-ink-200 bg-white px-1.5 py-0.5 font-mono">Esc</kbd>{" "}
              to close · Exact part numbers rank first
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useSearchOverlay() {
  const [open, setOpen] = useState(false);
  return {
    open,
    setOpen,
    openOverlay: () => setOpen(true),
    closeOverlay: () => setOpen(false),
  };
}
