"use client";

import { AvailabilityBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/products/product-image";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { formatNgn, isPurchasable } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";
import { motion } from "framer-motion";
import { ArrowRight, Check, ShoppingCart } from "lucide-react";
import Link from "next/link";

export function ProductCard({
  product,
  index = 0,
  compact = false,
}: {
  product: Product;
  index?: number;
  compact?: boolean;
}) {
  const { addProduct, open, lastAddedId } = useCart();
  const toast = useToast();
  const media = product.media[0];
  const purchasable = isPurchasable(product);
  const justAdded = lastAddedId === product.id;

  const handleAdd = () => {
    const result = addProduct(product);
    if (result.ok) {
      if (product.priceStatus === "verified") {
        toast.success(`${product.name} added to cart`);
      } else {
        toast.info(`${product.name} added — price will be confirmed before payment`);
      }
      open();
    } else {
      toast.info(result.reason ?? "This item cannot be added yet.");
    }
  };

  const awaiting = product.publication === "awaiting_verification";

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
      className="@container group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative block"
        aria-label={`View details for ${product.name}`}
      >
        <ProductImage
          media={media}
          alt={media?.alt ?? `${product.name} — product image pending`}
          className={cn("aspect-square w-full", compact && "aspect-[4/3]")}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        {awaiting && (
          <span className="absolute bottom-2.5 left-2.5 z-10 @min-[380px]:bottom-3 @min-[380px]:left-3">
            <Badge tone="gold">Awaiting verification</Badge>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3 @min-[380px]:gap-2.5 @min-[380px]:p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          {product.partNumber ? (
            <span className="max-w-full truncate rounded bg-ink-100 px-1.5 py-0.5 font-mono tracking-normal text-ink-700">
              {product.partNumber}
            </span>
          ) : (
            <span className="truncate">Part no. pending</span>
          )}
          {product.brandSlug && (
            <span className="ml-auto shrink-0 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-brand-700">
              {product.brandSlug.toUpperCase()}
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 font-display text-[14px] font-bold leading-snug text-ink-950 @min-[380px]:text-[15px]">
          <Link href={`/product/${product.slug}`} className="transition hover:text-brand-700">
            {product.name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <AvailabilityBadge status={product.availability} />
        </div>

        <div className="mt-auto pt-1">
          {product.priceStatus === "verified" && typeof product.priceNgn === "number" ? (
            <p className="font-display text-base font-extrabold tracking-tight text-brand-800 @min-[380px]:text-lg">
              {formatNgn(product.priceNgn)}
            </p>
          ) : product.priceStatus === "unverified" ? (
            <p className="font-display text-sm font-extrabold tracking-tight text-gold-700 @min-[380px]:text-[15px]">
              Price pending
            </p>
          ) : (
            <p className="text-[13px] font-medium text-ink-500 @min-[380px]:text-sm">Price on request</p>
          )}
        </div>

        {/* Buttons stack on very narrow cards, sit side-by-side once the card has room */}
        <div className="mt-1 flex flex-col gap-2 @min-[260px]:flex-row">
          <Link
            href={`/product/${product.slug}`}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-ink-200 px-3 text-[12.5px] font-semibold text-ink-800 transition hover:border-ink-400 hover:bg-ink-50 @min-[260px]:flex-1 @min-[380px]:h-10 @min-[380px]:text-[13px]"
          >
            View Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Button
            size="sm"
            variant={justAdded ? "gold" : "primary"}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
            className="h-9 w-full whitespace-nowrap @min-[260px]:flex-1 @min-[380px]:h-10"
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" /> Added
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" /> {purchasable ? "Add" : "Add · quote"}
              </>
            )}
          </Button>
        </div>
        {!purchasable && (
          <p className="line-clamp-2 text-[11px] leading-tight text-ink-400 @min-[210px]:line-clamp-none">
            Price not yet verified — added items are converted to a{" "}
            <Link
              href={`/contact#verification?part=${encodeURIComponent(product.partNumber ?? product.supplierName)}&product=${encodeURIComponent(product.name)}`}
              className="font-semibold text-brand-700 underline"
            >
              price-check request
            </Link>{" "}
            at checkout, never charged blind.
          </p>
        )}
      </div>
    </motion.article>
  );
}
