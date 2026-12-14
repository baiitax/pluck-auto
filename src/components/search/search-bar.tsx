"use client";

import { useDebounce } from "@/hooks/use-utils";
import { getSuggestions, type Suggestion } from "@/lib/search";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

/** Inline debounced search bar with instant suggestions (hero + shop sticky). */
export function SearchBar({
  placeholder = "Search by part number, product or vehicle…",
  autoFocusHint = true,
  className,
  large = false,
}: {
  placeholder?: string;
  autoFocusHint?: boolean;
  className?: string;
  large?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const debounced = useDebounce(query, 200);
  const suggestions = useMemo<Suggestion[]>(
    () => (focused && debounced.trim() ? getSuggestions(debounced, 6) : []),
    [focused, debounced],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (value: string) => {
    const v = value.trim();
    if (!v) return;
    setFocused(false);
    inputRef.current?.blur();
    router.push(`/shop?q=${encodeURIComponent(v)}`);
  };

  return (
    <div className={`relative ${className ?? ""}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(query);
        }}
        className={`flex items-center gap-2 rounded-full border border-ink-200 bg-white shadow-[0_10px_40px_rgb(10_36_28/0.14)] transition focus-within:border-gold-400 focus-within:ring-4 focus-within:ring-gold-400/20 ${
          large ? "h-14 px-5" : "h-12 px-4"
        }`}
      >
        <Search className={`shrink-0 text-brand-700 ${large ? "h-5 w-5" : "h-4.5 w-4.5"}`} />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={placeholder}
          aria-label="Search products"
          className={`min-w-0 flex-1 bg-transparent text-ink-900 placeholder:text-ink-400 focus:outline-none ${
            large ? "text-[15px]" : "text-sm"
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="text-ink-400 hover:text-ink-700"
            aria-label="Clear search"
          >
            ×
          </button>
        )}
        <button
          type="submit"
          className={`shrink-0 rounded-full bg-brand-800 font-semibold text-white transition hover:bg-brand-700 ${
            large ? "h-10 px-5 text-sm" : "h-9 px-4 text-[13px]"
          }`}
        >
          Search
        </button>
      </form>

      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-pop"
          >
            {suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (s.type === "query") go(s.label);
                  else router.push(s.href);
                  setFocused(false);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">{s.label}</span>
                  {s.type === "product" && s.sublabel && (
                    <span className="block truncate font-mono text-xs text-ink-500">{s.sublabel}</span>
                  )}
                </span>
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-brand-700">
                  {s.type === "product" ? "View" : "Search"}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {autoFocusHint && (
        <p className="mt-2 text-center text-[11.5px] text-white/70 md:text-left">
          Try <span className="font-mono font-semibold text-gold-300">1004011GD030</span> or{" "}
          <span className="font-mono font-semibold text-gold-300">E4G16-1003010</span>
        </p>
      )}
    </div>
  );
}
