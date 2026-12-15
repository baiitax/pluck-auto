"use client";

import { ProductImage, Watermark } from "@/components/products/product-image";
import type { ProductMedia } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { Expand, X } from "lucide-react";
import { useState } from "react";

/** Large primary image, thumbnail gallery, click-to-zoom lightbox. */
export function ProductGallery({
  media,
  productName,
}: {
  media: ProductMedia[];
  productName: string;
}) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const items: ProductMedia[] =
    media.length > 0
      ? media
      : [
          {
            src: "/products/placeholder-part.jpg",
            alt: `${productName} — verified product photograph pending`,
            width: 800,
            height: 800,
            permission: "placeholder",
            kind: "placeholder",
          },
        ];
  const current = items[Math.min(active, items.length - 1)];

  return (
    <div className="flex flex-col gap-3">
      <div className="group relative">
        <ProductImage
          media={current}
          alt={current.alt}
          className="aspect-square w-full rounded-2xl border border-border-subtle"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
          zoomOnHover={false}
        />
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label="Zoom product image"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-card backdrop-blur transition hover:bg-white"
        >
          <Expand className="h-4.5 w-4.5" />
        </button>
        <span className="absolute left-3 top-3 rounded-full bg-ink-950/70 px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-gold-300 backdrop-blur">
          Watermarked · {current.permission === "placeholder" ? "placeholder" : "verified image"}
        </span>
      </div>

      {items.length > 1 && (
        <ul className="flex gap-2.5 overflow-x-auto no-scrollbar">
          {items.map((m, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === active}
                className={`h-18 w-18 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  i === active ? "border-brand-700" : "border-transparent hover:border-ink-300"
                }`}
              >
                { }
                <img src={m.src} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-ink-950/92 p-4"
            onClick={() => setZoomed(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed product image"
          >
            <button
              type="button"
              aria-label="Close zoom"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
            <motion.div
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.94 }}
              className="relative max-h-[86vh] max-w-[92vw] overflow-hidden rounded-2xl bg-white"
              onClick={(e) => e.stopPropagation()}
            >
              { }
              <img
                src={current.src}
                alt={current.alt}
                className="max-h-[86vh] w-auto max-w-[92vw] object-contain"
              />
              <Watermark className="bottom-4 right-5 opacity-40" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
