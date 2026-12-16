import { ContactForm } from "@/components/forms/contact-form";
import { CompatibilityForm } from "@/components/forms/compatibility-form";
import { siteConfig } from "@/config/site";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ChevronDown,
  Mail,
  MessageCircle,
  PackageSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Contact Pluck Automobile — part verification requests, order assistance, delivery and returns information.",
  alternates: { canonical: "/contact" },
};

const faqs = [
  {
    q: "How do I know a part fits my vehicle?",
    a: "Every product shows its fitment verification status: verified, approximate, or unverified. If a match is only approximate, we ask you to confirm your model, year and engine with our team before ordering. You can also submit a part verification request with your vehicle details.",
  },
  {
    q: "Why don't some products show a price?",
    a: "We only publish prices that have been confirmed by the supplier for that SKU. Until a price is verified, the product shows “Price on request” and goes through availability and price confirmation before any payment.",
  },
  {
    q: "How do I search by part number?",
    a: "Type the part number into any search box — for example 1004011GD030 or E4G16-1003010. Exact part-number matches are ranked first in results.",
  },
  {
    q: "Can I pay with a card?",
    a: "Paystack integration is prepared but not yet enabled. For now, orders are confirmed first — we verify fitment, price and availability, then share payment instructions (bank transfer).",
  },
  {
    q: "Do you deliver across Nigeria?",
    a: "Yes — delivery options are offered at checkout, with the cost confirmed before payment. Pickup is also available where configured.",
  },
  {
    q: "What if the part I need isn't listed?",
    a: "Submit a part request with your vehicle details and existing part number if you have one. We check the supplier register and get back to you — we never invent products that aren't in the catalogue.",
  },
];

export default function ContactPage() {
  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="mb-9 max-w-2xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Contact</span>
        </nav>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
          Customer support
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Contact & Support
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
          Part verification, order assistance and general enquiries — reach the team through any
          channel below.
        </p>
      </header>

      <div className="mb-10 grid gap-3.5 sm:grid-cols-3">
        <a
          href={`mailto:${siteConfig.supportEmail}`}
          className="surface-card flex items-center gap-3 p-5 transition hover:shadow-card-hover"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Mail className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-[13px] font-bold text-ink-900">Email</span>
            <span className="block text-[12.5px] text-ink-500">{siteConfig.supportEmail}</span>
          </span>
        </a>
        <div className="surface-card flex items-center gap-3 p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-50 text-ink-500">
            <MessageCircle className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-[13px] font-bold text-ink-900">WhatsApp</span>
            <span className="block text-[12.5px] text-ink-500">
              {siteConfig.whatsapp ? "Chat with us" : "Not configured yet"}
            </span>
          </span>
        </div>
        <div className="surface-card flex items-center gap-3 p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-50 text-ink-500">
            <Truck className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-[13px] font-bold text-ink-900">Delivery & returns</span>
            <Link
              href="/policies/returns"
              className="block text-[12.5px] font-semibold text-brand-700 hover:underline"
            >
              Read the policy →
            </Link>
          </span>
        </div>
      </div>

      {/* Verification form */}
      <section id="verification" className="mb-12 scroll-mt-24 overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-card">
        <div className="border-b border-border-subtle bg-surface px-6 py-6 md:px-8">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-gold-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-600">
                Fitment confirmation
              </p>
              <h2 className="mt-0.5 font-display text-lg font-extrabold text-ink-950">
                Part verification request
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">
                Tell us your vehicle and the part you need. Our team checks the record manually —
                including when the record is incomplete. We never confirm compatibility by
                guesswork.
              </p>
            </div>
          </div>

          {/* How it works */}
          <ol className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Send your details",
                text: "Vehicle make, model, engine and the part you need — part number if you have one.",
              },
              {
                step: "2",
                title: "We check the register",
                text: "A team member matches it against confirmed supplier records. No guesswork.",
              },
              {
                step: "3",
                title: "You get a verified answer",
                text: "Fitment status, price and availability confirmed before any payment.",
              },
            ].map((s) => (
              <li
                key={s.step}
                className="rounded-xl border border-border-subtle bg-white p-4"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-800 font-display text-[11px] font-extrabold text-gold-300">
                  {s.step}
                </span>
                <p className="mt-2.5 text-[13px] font-bold text-ink-900">{s.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="px-6 py-6 md:px-8 md:py-7">
          <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
            <CompatibilityForm />
          </Suspense>
        </div>
      </section>

      {/* Contact form */}
      <section id="message" className="mb-12 scroll-mt-24 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-card md:p-8">
          <h2 className="mb-1 font-display text-lg font-extrabold text-ink-950">
            General enquiry
          </h2>
          <p className="mb-5 text-sm text-ink-500">
            Order assistance, delivery questions or anything else.
          </p>
          <ContactForm />
        </div>

        <div className="rounded-2xl bg-ink-950 p-6 text-white md:p-8">
          <h2 className="font-display text-lg font-extrabold">Order assistance</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            Already placed an order? Have your reference ready (it looks like{" "}
            <span className="font-mono font-bold text-gold-300">PLK-20261214-XXXX</span>) and send
            it with your question — we&apos;ll pull up the status.
          </p>
          <ul className="mt-5 space-y-3.5 text-sm text-ink-200">
            <li className="flex gap-2.5">
              <PackageSearch className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Track an order or ask about availability
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Get a part number verified against the supplier register
            </li>
            <li className="flex gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Delivery timing, pickup arrangements and returns
            </li>
          </ul>
          <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 text-[13px] leading-relaxed text-ink-200">
            Support hours and response times will be confirmed once our contact channels are
            fully configured. Email works today:{" "}
            <a href={`mailto:${siteConfig.supportEmail}`} className="font-bold text-gold-300 underline">
              {siteConfig.supportEmail}
            </a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24">
        <h2 className="mb-5 font-display text-xl font-extrabold text-ink-950 md:text-2xl">
          Frequently asked questions
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {faqs.map((f) => (
            <details key={f.q} className="group surface-card overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4.5 px-5 py-4 text-sm font-bold text-ink-900 marker:hidden">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-ink-400 transition group-open:rotate-180" />
              </summary>
              <p className="border-t border-border-subtle px-5 py-4 text-[13.5px] leading-relaxed text-ink-600">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
