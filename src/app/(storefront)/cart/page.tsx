"use client";

import { AvailabilityBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useCart } from "@/hooks/use-cart";
import { blockedLines, cartSubtotal, formatNgn } from "@/lib/pricing";
import { motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

export default function CartPage() {
  const { lines, setQuantity, removeLine, count, subtotal, clear } = useCart();
  const blocked = useMemo(() => blockedLines(lines), [lines]);
  const payable = cartSubtotal(lines);

  if (lines.length === 0) {
    return (
      <div className="container-x pb-20 pt-28 md:pt-32">
        <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-950 md:text-3xl">
          Your Cart
        </h1>
        <EmptyState
          icon={<ShoppingCart className="h-10 w-10" />}
          title="Your cart is empty"
          description="Nothing here yet. Browse the catalogue or search by part number to find what you need."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <ButtonLink href="/shop" size="lg">
                Explore Spare Parts
              </ButtonLink>
              <ButtonLink href="/vehicles" size="lg" variant="outline">
                Find Parts for My Vehicle
              </ButtonLink>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-x pb-24 pt-28 md:pt-32">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-950 md:text-3xl">
            Your Cart
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {count} {count === 1 ? "item" : "items"}
          </p>
        </div>
        <button
          type="button"
          onClick={clear}
          className="text-sm font-semibold text-ink-400 underline-offset-2 transition hover:text-red-600 hover:underline"
        >
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3.5">
          {lines.map((line) => {
            const blockedLine = line.priceStatus !== "verified" || !line.priceNgn;
            return (
              <motion.li
                key={line.productId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-4 rounded-2xl border border-border-subtle bg-white p-4 shadow-card"
              >
                <Link
                  href={`/product/${line.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-warm sm:h-28 sm:w-28"
                >
                  { }
                  <img
                    src={line.image ?? "/products/placeholder-part.svg"}
                    alt={line.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/product/${line.slug}`}
                        className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink-950 hover:text-brand-700"
                      >
                        {line.name}
                      </Link>
                      {line.partNumber && (
                        <p className="mt-1 font-mono text-xs text-ink-500">{line.partNumber}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.productId)}
                      aria-label={`Remove ${line.name}`}
                      className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <AvailabilityBadge status={line.availability} />
                    {blockedLine && (
                      <span className="rounded-full border border-gold-200 bg-gold-50 px-2.5 py-1 text-[11px] font-semibold text-gold-800">
                        Price pending verification
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center rounded-full border border-ink-200">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity(line.productId, line.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center text-ink-600 hover:text-brand-700"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{line.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity(line.productId, line.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center text-ink-600 hover:text-brand-700"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="font-display text-base font-extrabold text-brand-800">
                      {line.priceStatus === "verified" && line.priceNgn
                        ? formatNgn(line.priceNgn * line.quantity)
                        : "On request"}
                    </p>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>

        <aside className="sticky top-28 h-fit rounded-2xl border border-border-subtle bg-white p-5 shadow-card">
          <h2 className="font-display text-base font-extrabold text-ink-950">Order summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Items ({count})</dt>
              <dd className="font-semibold text-ink-900">{formatNgn(payable)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Shipping estimate</dt>
              <dd className="text-right text-ink-500">
                Calculated at checkout where supported
              </dd>
            </div>
            <div className="flex justify-between border-t border-border-subtle pt-3">
              <dt className="font-bold text-ink-900">Subtotal</dt>
              <dd className="font-display text-xl font-extrabold text-ink-950">
                {formatNgn(subtotal)}
              </dd>
            </div>
          </dl>

          {blocked.length > 0 && (
            <div className="mt-4 flex gap-2.5 rounded-xl border border-gold-200 bg-gold-50 p-3.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
              <div>
                <p className="text-[12.5px] font-bold leading-snug text-gold-900">
                  {blocked.length} item{blocked.length > 1 ? "s" : ""} need price confirmation
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-gold-800">
                  Unverified items can&apos;t be purchased directly. They&apos;ll be converted into a
                  quote request at checkout so our team can confirm price and availability.
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-2.5">
            <ButtonLink href="/checkout" size="lg" variant="gold" className="w-full">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/shop" variant="outline" className="w-full">
              Continue shopping
            </ButtonLink>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed text-ink-400">
            All prices are validated server-side before an order is created. Items with unverified
            pricing or availability cannot be purchased directly.
          </p>
        </aside>
      </div>

      <div className="mt-8 flex justify-center">
        <Button variant="ghost" onClick={clear} className="text-ink-400">
          <Trash2 className="h-4 w-4" /> Remove all items
        </Button>
      </div>
    </div>
  );
}
