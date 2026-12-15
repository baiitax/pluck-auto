"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/feedback";
import { siteConfig } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Car,
  MapPin,
  MessageSquareText,
  Phone,
  ScanSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const valueProps = [
  {
    icon: Car,
    title: "Vehicle-focused discovery",
    body: "Start from your make, model, year and engine — not just a keyword box.",
  },
  {
    icon: ScanSearch,
    title: "Part-number search",
    body: "Search supplier SKUs and part numbers like 1004011GD030 with exact-match ranking.",
  },
  {
    icon: BadgeCheck,
    title: "Compatibility verification",
    body: "Every fitment shows its verification status. Uncertain matches go through manual review.",
  },
  {
    icon: MapPin,
    title: "Nigerian trade ordering",
    body: "Quote-led pricing in Naira, local delivery options and a team that understands how parts are bought here.",
  },
];

export function WhyPluck() {
  return (
    <section className="container-x py-14 md:py-20">
      <SectionHeading
        eyebrow="Why Pluck Automobile"
        title="Built for buyers who need the right part, the first time"
        align="center"
        description="We don't claim what we can't back up. We help trade buyers find, verify and order parts with clarity — and show our work on every record."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {valueProps.map((v, i) => (
          <motion.div
            key={v.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.07 }}
            className="surface-card p-5 transition hover:shadow-card-hover"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-900 text-gold-300">
              <v.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-bold text-ink-950">{v.title}</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{v.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function VerificationAssist() {
  const [partNumber, setPartNumber] = useState("");
  const toast = useToast();

  return (
    <section id="verification" className="scroll-mt-28 bg-brand-950 py-14 text-white md:py-20">
      <div className="container-x grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
            Part verification assistance
          </p>
          <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight md:text-3xl">
            Not sure the part fits your vehicle?
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-brand-100/90 md:text-base">
            Send us the part number (and a photo if you have one) together with your vehicle
            details. Our team checks the record manually and comes back to you — we never guess
            compatibility.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/contact#verification" variant="gold" size="lg">
              <ShieldCheck className="h-4.5 w-4.5" /> Request Verification
            </ButtonLink>
            <ButtonLink
              href="/vehicles"
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/15"
            >
              <Car className="h-4.5 w-4.5" /> Find Parts for My Vehicle
            </ButtonLink>
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm md:p-6">
          <label htmlFor="quick-part" className="text-[13px] font-semibold text-gold-300">
            Quick part-number check
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="quick-part"
              value={partNumber}
              onChange={(e) => setPartNumber(e.target.value)}
              placeholder="e.g. E4G16-1003010"
              className="h-12 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-4 font-mono text-sm text-white placeholder:text-brand-200/60 focus:border-gold-400 focus:outline-none"
            />
            <Button
              variant="gold"
              onClick={() => {
                if (!partNumber.trim()) {
                  toast.info("Enter a part number to check.");
                  return;
                }
                window.location.href = `/contact#verification?part=${encodeURIComponent(partNumber.trim())}`;
              }}
            >
              Check
            </Button>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-brand-100/70">
            We&apos;ll tell you what the record shows — including when it doesn&apos;t show enough.
          </p>
          <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[12.5px] text-brand-100/85">
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" /> Exact part-number
              lookup across the catalogue
            </li>
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" /> Vehicle fitment
              checked against supplier records
            </li>
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" /> Manual review for
              uncertain or incomplete records
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function SupportSection() {
  return (
    <section className="container-x py-14 md:py-20">
      <div className="grid overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-card lg:grid-cols-2">
        <div className="relative min-h-64">
          <Image
            src="/images/workshop-parts.jpg"
            alt="Spare parts counter with organised stock"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/50 to-transparent" />
        </div>
        <div className="p-6 md:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-600">Customer support</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-ink-950">
            Real help when you need it
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Questions about fitment, delivery or an existing order? Reach the Pluck Automobile
            team through any of these channels.
          </p>
          <div className="mt-6 grid gap-3">
            <Link
              href="/contact"
              className="flex items-center gap-3 rounded-xl border border-ink-200 p-4 transition hover:border-brand-400 hover:bg-brand-50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink-900">Contact page</span>
                <span className="block text-xs text-ink-500">Enquiries, order assistance, FAQs</span>
              </span>
            </Link>
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="flex items-center gap-3 rounded-xl border border-ink-200 p-4 transition hover:border-brand-400 hover:bg-brand-50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Phone className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink-900">{siteConfig.supportEmail}</span>
                <span className="block text-xs text-ink-500">Email support</span>
              </span>
            </a>
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-ink-200 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-50 text-ink-500">
                <Truck className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink-700">Delivery & returns</span>
                <Link href="/policies/returns" className="block text-xs font-semibold text-brand-700 hover:underline">
                  Read the delivery and returns policy →
                </Link>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const toast = useToast();

  return (
    <section className="container-x pb-16">
      {/* Layered like the hero: solid base + gradient layer + stripes as its
          own layer — speed-stripes and gradient must not share background-image. */}
      <div className="relative overflow-hidden rounded-2xl bg-brand-950 px-6 py-10 md:px-10 md:py-12">
        <div
          className="absolute inset-0 bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950"
          aria-hidden
        />
        <div className="speed-stripes absolute inset-0" aria-hidden />
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Trade account CTA */}
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
              Trade accounts
            </p>
            <h2 className="mt-2 font-display text-xl font-extrabold text-white md:text-2xl">
              Ready to source parts with confidence?
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-100/85">
              Open a business account, complete verification with our team and manage your orders
              from one place — with fitment status on every record you buy against.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="/account/signup" variant="gold" size="lg">
                Open a trade account
              </ButtonLink>
              <ButtonLink
                href="/contact"
                variant="outline"
                size="lg"
                className="border-white/30 bg-white/10 text-white hover:border-white/60 hover:bg-white/15"
              >
                Talk to the team
              </ButtonLink>
            </div>
          </div>

          {/* Trade bulletin signup */}
          <div className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm md:p-6">
            <h3 className="font-display text-base font-bold text-white">Join the trade bulletin</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-brand-100/85">
              New catalogue records, fitment tips and stock updates for trade buyers. No spam —
              unsubscribe anytime.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                  toast.error("Enter a valid email address.");
                  return;
                }
                try {
                  const res = await fetch("/api/requests", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      kind: "contact",
                      payload: {
                        name: "Newsletter subscriber",
                        phone: "00000000000",
                        email,
                        subject: "Newsletter subscription",
                        message: `Subscribe ${email} to the Pluck Automobile mailing list.`,
                      },
                    }),
                  });
                  if (!res.ok) {
                    toast.error("Could not subscribe right now — please try again.");
                    return;
                  }
                } catch {
                  toast.error("Network error — please try again.");
                  return;
                }
                setDone(true);
                toast.success("You're subscribed — thank you!");
              }}
              className="mt-4 flex gap-2"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@business.com"
                className="h-12 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-4 text-sm text-white placeholder:text-brand-200/60 focus:border-gold-400 focus:outline-none"
              />
              <Button type="submit" variant="gold" disabled={done} className="h-12 shrink-0 px-5">
                {done ? "Subscribed" : "Subscribe"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
