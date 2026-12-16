"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const MIN_VISIBLE_MS = 700;
const SAFETY_MS = 4000;

/**
 * Page-load curtain featuring the Pluck Automobile logo.
 *
 * - Rendered in the initial HTML so there is no flash of page content.
 * - Stays up for a minimum beat, then leaves once `window.load` fires.
 * - Fades out via AnimatePresence; a CSS safety animation guarantees the
 *   curtain can never trap the page if JavaScript fails (`page-preloader-safety`).
 * - Only lives for the lifetime of one hard navigation — client-side route
 *   changes do not remount the layout, so it never reappears mid-session.
 */
export function PagePreloader() {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);

  // Hide when the page has loaded (or immediately if it already has),
  // never before the minimum beat so the logo can actually be seen.
  useEffect(() => {
    const startedAt = performance.now();
    let finished = false;

    const hide = () => {
      if (finished) return;
      finished = true;
      const remaining = Math.max(0, MIN_VISIBLE_MS - (performance.now() - startedAt));
      window.setTimeout(() => setVisible(false), remaining);
    };

    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide, { once: true });

    const safety = window.setTimeout(hide, SAFETY_MS);
    return () => {
      window.removeEventListener("load", hide);
      window.clearTimeout(safety);
    };
  }, []);

  // Lock background scrolling only while the curtain is up.
  useEffect(() => {
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="page-preloader"
          role="status"
          aria-label="Loading page"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.45, ease: "easeOut" }}
          className="page-preloader-safety fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-surface"
        >
          {/* Faint brand atmosphere: diagonal speed-stripes + green glow */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="speed-stripes absolute inset-0 opacity-30" />
            <div className="absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-3xl" />
          </div>

          <div className="relative flex flex-col items-center px-6 text-center">
            <motion.img
              src="/brand/pluck-logo-sm.png"
              alt="Pluck Automobile"
              width={168}
              height={61}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: reduce ? 0 : 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-20 w-auto drop-shadow-sm md:h-24"
            />

            {/* Indeterminate progress sweep */}
            <div
              aria-hidden
              className="mt-7 h-1 w-44 overflow-hidden rounded-full bg-ink-100 md:w-52"
            >
              <div className="preloader-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-brand-600" />
            </div>

            <p className="mt-4 text-[10.5px] font-bold uppercase tracking-[0.3em] text-ink-400">
              Loading
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
