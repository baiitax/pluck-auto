"use client";

import { AvailabilityBadge, Badge, PriceBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { formatNgn, isPurchasable } from "@/lib/pricing";
import type { Product } from "@/types";
import { Check, Minus, Plus, ShoppingCart, FileSearch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function PurchasePanel({ product }: { product: Product }) {
  const { addProduct, open, lastAddedId } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const purchasable = isPurchasable(product);
  const justAdded = lastAddedId === product.id;

  const add = () => {
    const res = addProduct(product, qty);
    if (res.ok) {
      toast.success(`${product.name} added to cart`);
      open();
    } else {
      toast.info(res.reason ?? "This item cannot be added yet.");
    }
  };

  const requestHref = `/contact#verification?part=${encodeURIComponent(
    product.partNumber ?? product.supplierName,
  )}&product=${encodeURIComponent(product.name)}`;

  return (
    <div className="sticky top-28 rounded-2xl border border-border-subtle bg-white p-5 shadow-card md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <AvailabilityBadge status={product.availability} />
        <PriceBadge status={product.priceStatus} />
        {product.publication === "awaiting_verification" && (
          <Badge tone="gold">Record awaiting verification</Badge>
        )}
      </div>

      <div className="mt-4">
        {product.priceStatus === "verified" && typeof product.priceNgn === "number" ? (
          <>
            <p className="font-display text-3xl font-extrabold tracking-tight text-brand-800">
              {formatNgn(product.priceNgn)}
            </p>
            <p className="mt-1 text-xs text-ink-500">NGN · verified supplier pricing</p>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-extrabold text-ink-800">Price on request</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-500">
              No verified price published for this SKU yet. Request availability and we&apos;ll
              confirm price and stock before any payment.
            </p>
          </>
        )}
      </div>

      {product.fulfilmentEstimate && (
        <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
          Estimated fulfilment: {product.fulfilmentEstimate}
        </p>
      )}

      {purchasable && (
        <div className="mt-5 flex items-center gap-3">
          <div className="flex items-center rounded-full border border-ink-200">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-11 w-11 items-center justify-center text-ink-600 hover:text-brand-700"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-sm font-bold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              className="flex h-11 w-11 items-center justify-center text-ink-600 hover:text-brand-700"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <span className="text-xs text-ink-400">units available to order</span>
        </div>
      )}

      <div className="mt-4 grid gap-2.5">
        {purchasable ? (
          <Button size="lg" onClick={add} variant={justAdded ? "gold" : "primary"}>
            {justAdded ? (
              <>
                <Check className="h-4.5 w-4.5" /> Added to cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-4.5 w-4.5" /> Add to cart — {formatNgn((product.priceNgn ?? 0) * qty)}
              </>
            )}
          </Button>
        ) : (
          <>
            <ButtonLink href={requestHref} size="lg" variant="gold">
              <FileSearch className="h-4.5 w-4.5" /> Request availability & price
            </ButtonLink>
            <Button size="lg" variant="outline" onClick={add}>
              {justAdded ? (
                <>
                  <Check className="h-4.5 w-4.5" /> Added — price pending
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4.5 w-4.5" /> Add to cart — price pending
                </>
              )}
            </Button>
          </>
        )}
        <ButtonLink href="/vehicles" size="lg" variant="outline">
          Check fit for my vehicle
        </ButtonLink>
      </div>

      {/* Compatibility warning — required notice */}
      <div className="mt-5 rounded-xl border border-gold-200 bg-gold-50 p-3.5">
        <p className="text-[12.5px] leading-relaxed text-gold-900">
          <strong className="font-bold">Please verify your vehicle&apos;s model, year and engine
          specification before ordering.</strong>{" "}
          Our team can assist with part compatibility verification.{" "}
          <Link href="/contact#verification" className="font-bold underline hover:text-gold-700">
            Request verification →
          </Link>
        </p>
      </div>

      <dl className="mt-5 space-y-2.5 border-t border-border-subtle pt-4 text-[13px]">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-500">Part number</dt>
          <dd className="text-right font-mono font-semibold text-ink-900">
            {product.partNumber ?? "Pending confirmation"}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-500">Supplier record</dt>
          <dd className="text-right font-semibold text-ink-900">{product.supplierName}</dd>
        </div>
        {product.qualityClassification && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Quality class</dt>
            <dd className="text-right font-semibold text-ink-900">
              {product.qualityClassification}
            </dd>
          </div>
        )}
        {product.warranty && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Warranty</dt>
            <dd className="text-right font-semibold text-ink-900">{product.warranty}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
