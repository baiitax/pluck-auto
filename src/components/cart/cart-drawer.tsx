"use client";

import { AvailabilityBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { formatNgn } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export function CartDrawer() {
  const { lines, isOpen, close, subtotal, blocked, count, setQuantity, removeLine } = useCart();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    if (isOpen) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] bg-ink-950/55 backdrop-blur-sm"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink-950">Your Cart</h2>
                <p className="text-xs text-ink-500">
                  {count} {count === 1 ? "item" : "items"}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close cart"
                className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-800"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                  <ShoppingBag className="h-7 w-7 text-brand-700" />
                </div>
                <h3 className="font-display text-base font-bold text-ink-900">Your cart is empty</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                  Browse the catalogue or search by part number to get started.
                </p>
                <ButtonLink href="/shop" onClick={close} className="mt-5">
                  Explore Spare Parts
                </ButtonLink>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 py-4">
                  <ul className="space-y-3">
                    {lines.map((line) => (
                      <li
                        key={line.productId}
                        className="flex gap-3 rounded-xl border border-border-subtle bg-white p-3"
                      >
                        <Link
                          href={`/product/${line.slug}`}
                          onClick={close}
                          className="h-18 w-18 shrink-0 overflow-hidden rounded-lg bg-surface-warm"
                        >
                          { }
                          <img
                            src={line.image ?? "/products/placeholder-part.svg"}
                            alt={line.name}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <Link
                            href={`/product/${line.slug}`}
                            onClick={close}
                            className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink-900 hover:text-brand-700"
                          >
                            {line.name}
                          </Link>
                          {line.partNumber && (
                            <p className="mt-0.5 font-mono text-[11px] text-ink-500">{line.partNumber}</p>
                          )}
                          <div className="mt-1">
                            <AvailabilityBadge status={line.availability} />
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center rounded-full border border-ink-200">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => setQuantity(line.productId, line.quantity - 1)}
                                className="flex h-7 w-7 items-center justify-center text-ink-600 hover:text-brand-700"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center text-[13px] font-bold">{line.quantity}</span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => setQuantity(line.productId, line.quantity + 1)}
                                className="flex h-7 w-7 items-center justify-center text-ink-600 hover:text-brand-700"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="text-right">
                              <p className="font-display text-sm font-extrabold text-brand-800">
                                {line.priceStatus === "verified" && line.priceNgn
                                  ? formatNgn(line.priceNgn * line.quantity)
                                  : "On request"}
                              </p>
                              <button
                                type="button"
                                onClick={() => removeLine(line.productId)}
                                className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-400 transition hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" /> Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {blocked.length > 0 && (
                    <div className="mt-4 rounded-xl border border-gold-200 bg-gold-50 p-3.5">
                      <p className="text-[12.5px] font-semibold text-gold-800">
                        {blocked.length} item{blocked.length > 1 ? "s" : ""} need availability &
                        price confirmation
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-gold-700/90">
                        Items without a verified price can&apos;t be purchased directly. They&apos;ll be
                        converted into a quote request at checkout.
                      </p>
                    </div>
                  )}
                </div>

                <footer className="border-t border-border-subtle bg-surface px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink-600">Subtotal</span>
                    <span className="font-display text-xl font-extrabold text-ink-950">
                      {formatNgn(subtotal)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-400">
                    Verified-price items only. Shipping calculated at checkout where supported.
                  </p>
                  <div className="mt-3 grid gap-2">
                    <ButtonLink
                      href="/checkout"
                      onClick={close}
                      size="lg"
                      className={cn("w-full")}
                      variant="gold"
                    >
                      Proceed to Checkout
                    </ButtonLink>
                    <div className="grid grid-cols-2 gap-2">
                      <ButtonLink href="/cart" onClick={close} variant="outline">
                        View Cart
                      </ButtonLink>
                      <Button variant="ghost" onClick={close}>
                        Continue Shopping
                      </Button>
                    </div>
                  </div>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
