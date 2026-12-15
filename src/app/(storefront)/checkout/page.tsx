"use client";

import { AvailabilityBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/form-fields";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { blockedLines, cartSubtotal, formatNgn } from "@/lib/pricing";
import { checkoutSchema, type CheckoutForm } from "@/lib/validation/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa",
  "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba",
  "Yobe", "Zamfara",
];

type ServerResponse = {
  ok: boolean;
  orderNumber: string;
  status: string;
  subtotal: number;
  quoteCount: number;
  quoteItems: { name: string; reason: string }[];
  message: string;
  paymentNote: string;
  error?: string;
  issues?: Record<string, string[]>;
};

const OWNER_KEY_STORAGE = "pluck:owner-key";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Stable per-browser checkout capability key (Phase 02B, SEC-02A-003). */
function getOwnerKey(): string {
  try {
    const existing = window.sessionStorage.getItem(OWNER_KEY_STORAGE);
    if (existing && UUID_RE.test(existing)) return existing;
    const fresh = crypto.randomUUID();
    window.sessionStorage.setItem(OWNER_KEY_STORAGE, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

export default function CheckoutPage() {
  const { lines, subtotal, clear, count } = useCart();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [response, setResponse] = useState<ServerResponse | null>(null);

  const blocked = blockedLines(lines);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      deliveryOption: "delivery",
      paymentMethod: "confirm_first",
    },
  });

  const deliveryOption = watch("deliveryOption");
  const paymentMethod = watch("paymentMethod");

  if (response) {
    return (
      <div className="container-x pb-24 pt-28 md:pt-32">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-white p-7 text-center shadow-card md:p-10"
        >
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
            <CheckCircle2 className="h-8 w-8 text-brand-700" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-ink-950">
            {response.quoteCount > 0 ? "Request received" : "Order received"}
          </h1>
          <p className="mt-2 font-mono text-sm font-bold text-gold-700">
            Reference: {response.orderNumber}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-ink-600">{response.message}</p>

          {response.quoteCount > 0 && (
            <div className="mt-5 rounded-xl border border-gold-200 bg-gold-50 p-4 text-left">
              <p className="text-[13px] font-bold text-gold-900">Awaiting confirmation:</p>
              <ul className="mt-2 space-y-1.5">
                {response.quoteItems.map((q, i) => (
                  <li key={i} className="text-[13px] text-gold-800">
                    • {q.name} — <em>{q.reason}</em>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5 rounded-xl bg-ink-50 p-4 text-left text-[13px] leading-relaxed text-ink-600">
            <ShieldCheck className="mb-1.5 h-4 w-4 text-brand-700" />
            {response.paymentNote}
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <ButtonLink href="/shop">Continue shopping</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Contact support
            </ButtonLink>
          </div>
        </motion.div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-x pb-20 pt-28 md:pt-32">
        <h1 className="mb-6 font-display text-2xl font-extrabold text-ink-950">Checkout</h1>
        <EmptyState
          title="Nothing to check out"
          description="Your cart is empty. Add some parts first."
          action={<ButtonLink href="/shop">Explore Spare Parts</ButtonLink>}
        />
      </div>
    );
  }

  const onSubmit = async (values: CheckoutForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: values,
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          // Session-stable capability key stamped onto the order + items
          // (Phase 02B): lets this browser append/track its own order without
          // exposing anyone else's (SEC-02A-003). Server falls back to its own.
          ownerKey: getOwnerKey(),
        }),
      });
      const data = (await res.json()) as ServerResponse;
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setResponse(data);
      clear();
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x pb-24 pt-28 md:pt-32">
      <Link
        href="/cart"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </Link>
      <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
        Checkout
      </h1>
      <p className="mt-1.5 text-sm text-ink-500">
        NGN ₦ · Delivery across Nigeria · No payment is taken until availability and price are
        confirmed
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="surface-card p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-950">
              <BadgeCheck className="h-5 w-5 text-brand-700" /> Customer information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="fullName" label="Full name" required error={errors.fullName?.message}>
                <Input id="fullName" autoComplete="name" invalid={!!errors.fullName} {...register("fullName")} />
              </Field>
              <Field id="phone" label="Phone number" required error={errors.phone?.message} hint="WhatsApp-friendly number">
                <Input id="phone" type="tel" autoComplete="tel" placeholder="0801 234 5678" invalid={!!errors.phone} {...register("phone")} />
              </Field>
              <Field id="email" label="Email address" required error={errors.email?.message} className="sm:col-span-2">
                <Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} />
              </Field>
            </div>
          </section>

          <section className="surface-card p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-950">
              <Truck className="h-5 w-5 text-brand-700" /> Delivery
            </h2>
            <div className="grid gap-4">
              <Field id="address" label="Delivery address" required error={errors.address?.message}>
                <Textarea id="address" rows={2} autoComplete="street-address" invalid={!!errors.address} {...register("address")} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="state" label="State" required error={errors.state?.message}>
                  <Select id="state" defaultValue="" invalid={!!errors.state} {...register("state")}>
                    <option value="" disabled>Select state</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Select>
                </Field>
                <Field id="city" label="City / area" required error={errors.city?.message}>
                  <Input id="city" autoComplete="address-level2" invalid={!!errors.city} {...register("city")} />
                </Field>
              </div>

              <Field id="deliveryOption" label="Delivery option" required error={errors.deliveryOption?.message}>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    { value: "delivery", label: "Door delivery", note: "To your address" },
                    { value: "pickup", label: "Pickup", note: "Collect from our location" },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                        deliveryOption === opt.value
                          ? "border-brand-700 bg-brand-50 ring-2 ring-brand-200"
                          : "border-ink-200 hover:border-ink-400"
                      }`}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        className="mt-1 accent-brand-700"
                        {...register("deliveryOption")}
                      />
                      <span>
                        <span className="block text-sm font-bold text-ink-900">{opt.label}</span>
                        <span className="block text-xs text-ink-500">{opt.note}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </Field>
            </div>
          </section>

          <section className="surface-card p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-950">
              <CreditCard className="h-5 w-5 text-brand-700" /> Payment method
            </h2>
            <div className="grid gap-2.5">
              {[
                {
                  value: "confirm_first",
                  label: "Confirm first, then pay",
                  note: "Recommended — we confirm fitment, price and availability, then send payment instructions.",
                  icon: ShieldCheck,
                  disabled: false,
                },
                {
                  value: "bank_transfer",
                  label: "Bank transfer",
                  note: "Account details are shared after your order is confirmed.",
                  icon: Banknote,
                  disabled: false,
                },
                {
                  value: "paystack",
                  label: "Paystack (card / transfer)",
                  note: "Integration prepared but not yet enabled — no card payment will be taken.",
                  icon: CreditCard,
                  disabled: true,
                },
              ].map((m) => (
                <label
                  key={m.value}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                    m.disabled
                      ? "cursor-not-allowed border-ink-100 bg-ink-50 opacity-70"
                      : paymentMethod === m.value
                        ? "border-brand-700 bg-brand-50 ring-2 ring-brand-200"
                        : "border-ink-200 hover:border-ink-400"
                  }`}
                >
                  <input
                    type="radio"
                    value={m.value}
                    disabled={m.disabled}
                    className="mt-1 accent-brand-700"
                    {...register("paymentMethod")}
                  />
                  <span className="flex gap-2.5">
                    <m.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                    <span>
                      <span className="block text-sm font-bold text-ink-900">
                        {m.label}
                        {m.disabled && (
                          <span className="ml-2 rounded-full bg-ink-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-600">
                            Coming soon
                          </span>
                        )}
                      </span>
                      <span className="block text-xs leading-snug text-ink-500">{m.note}</span>
                    </span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <Field id="notes" label="Order notes" required={false} error={errors.notes?.message}>
                <Textarea id="notes" rows={2} placeholder="Anything we should know about your vehicle or delivery?" {...register("notes")} />
              </Field>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="sticky top-28 h-fit rounded-2xl border border-border-subtle bg-white p-5 shadow-card">
          <h2 className="font-display text-base font-extrabold text-ink-950">Order summary</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {lines.map((line) => (
              <li key={line.productId} className="flex gap-3">
                { }
                <img
                  src={line.image ?? "/products/placeholder-part.svg"}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink-900">
                    {line.name}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    Qty {line.quantity} ·{" "}
                    {line.priceStatus === "verified" && line.priceNgn
                      ? formatNgn(line.priceNgn * line.quantity)
                      : "price pending"}
                  </p>
                </div>
                <AvailabilityBadge status={line.availability} />
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Items ({count})</dt>
              <dd className="font-semibold text-ink-900">{formatNgn(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Delivery</dt>
              <dd className="text-ink-500">
                {deliveryOption === "pickup" ? "Free pickup" : "Confirmed before payment"}
              </dd>
            </div>
            <div className="flex justify-between border-t border-border-subtle pt-2.5">
              <dt className="font-bold text-ink-900">Total (verified items)</dt>
              <dd className="font-display text-lg font-extrabold text-ink-950">
                {formatNgn(cartSubtotal(lines))}
              </dd>
            </div>
          </dl>

          {blocked.length > 0 && (
            <div className="mt-4 rounded-xl border border-gold-200 bg-gold-50 p-3.5 text-[12.5px] leading-relaxed text-gold-900">
              <strong>{blocked.length} item{blocked.length > 1 ? "s" : ""}</strong> without a
              verified price will be sent as a quote request — you&apos;ll only pay after we confirm
              price and availability.
            </div>
          )}

          <Button type="submit" size="lg" variant="gold" className="mt-5 w-full" disabled={submitting}>
            {submitting ? "Placing order…" : "Place order"}
          </Button>

          <p className="mt-3.5 text-[11.5px] leading-relaxed text-ink-400">
            By placing this order you agree to our{" "}
            <Link href="/policies/terms" className="underline hover:text-ink-600">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/policies/returns" className="underline hover:text-ink-600">
              returns policy
            </Link>
            . Prices are validated server-side; no payment is processed on this step.
          </p>
        </aside>
      </form>
    </div>
  );
}
