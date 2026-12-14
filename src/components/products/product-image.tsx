"use client";

import { cn } from "@/lib/utils";
import type { ProductMedia } from "@/types";
import Image from "next/image";
import { useState } from "react";

/**
 * Product media with the Pluck Automobile watermark overlay.
 *
 * The watermark sits bottom-right at low opacity so it never obscures the
 * product. Originals remain stored unmodified (media.originalSrc) for future
 * reprocessing into watermarked derivatives.
 */
export function ProductImage({
  media,
  alt,
  className,
  sizes,
  priority = false,
  watermark = true,
  zoomOnHover = true,
}: {
  media?: ProductMedia;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  watermark?: boolean;
  zoomOnHover?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = failed ? "/products/placeholder-part.svg" : media?.src ?? "/products/placeholder-part.svg";
  const isRaster = /\.(jpg|jpeg|png|webp|avif)(\?|$)/i.test(src);

  return (
    <div className={cn("relative overflow-hidden bg-surface-warm", className)}>
      {isRaster ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes ?? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
          className={cn(
            "object-cover transition-transform duration-500 ease-out",
            zoomOnHover && "group-hover:scale-[1.05]",
          )}
          priority={priority}
          onError={() => setFailed(true)}
        />
      ) : (
         
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className={cn(
            "h-full w-full object-cover transition-transform duration-500 ease-out",
            zoomOnHover && "group-hover:scale-[1.05]",
          )}
          onError={() => setFailed(true)}
        />
      )}

      {media?.kind === "vehicle" && (
        <span className="absolute left-3 top-3 rounded-full bg-ink-950/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-300 backdrop-blur-sm">
          Vehicle visual · not a part photo
        </span>
      )}

      {watermark && <Watermark />}
    </div>
  );
}

export function Watermark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute bottom-2 right-2.5 flex select-none items-center gap-1.5 opacity-[0.32] mix-blend-multiply",
        className,
      )}
    >
      <img src="/brand/watermark-mark.png" alt="" width={26} height={13} className="h-3.5 w-auto" />
      <span className="font-display text-[8px] font-extrabold uppercase tracking-[0.18em] text-brand-900">
        Pluck Automobile
      </span>
    </div>
  );
}
