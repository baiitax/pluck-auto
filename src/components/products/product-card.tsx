"use client";

import { AvailabilityBadge, Badge, PriceBadge } from "@/components/ui/badge";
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
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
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
          <span className="absolute bottom-3 left-3 z-10">
            <Badge tone="gold">Awaiting verification</Badge>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          {product.partNumber ? (
            <span className="rounded bg-ink-100 px-1.5 py-0.5 font-mono tracking-normal text-ink-700">
              {product.partNumber}
            </span>
          ) : (
            <span>Part no. pending</span>
          )}
          {product.brandSlug && <span className="text-brand-700">{product.brandSlug.toUpperCase()}</span>}
        </div>

        <h3 className="font-display text-[15px] font-bold leading-snug text-ink-950">
          <Link href={`/product/${product.slug}`} className="transition hover:text-brand-700">
            {product.name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <AvailabilityBadge status={product.availability} />
          {product.priceStatus !== "verified" && <PriceBadge status={product.priceStatus} />}
        </div>

        <div className="mt-auto pt-1">
          {product.priceStatus === "verified" && typeof product.priceNgn === "number" ? (
            <p className="font-display text-lg font-extrabold tracking-tight text-brand-800">
              {formatNgn(product.priceNgn)}
            </p>
          ) : (
            <p className="text-sm font-medium text-ink-500">Price on request</p>
          )}
        </div>

        <div className="mt-1 flex gap-2">
          <Link
            href={`/product/${product.slug}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-ink-200 text-[13px] font-semibold text-ink-800 transition hover:border-ink-400 hover:bg-ink-50"
          >
            View Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Button
            size="sm"
            variant={justAdded ? "gold" : "primary"}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
            className="h-10 flex-1 rounded-full"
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
          <p className="text-[11px] leading-tight text-ink-400">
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
