"use client";

import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/feedback";
import { brands } from "@/data/catalogue";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Store, Truck, Users } from "lucide-react";

/**
 * Slim coverage strip — real catalogue brand list, rendered as a
 * marketing-grade trust bar beneath the hero.
 */
export function BrandStrip() {
  return (
    <section aria-label="Catalogue brand coverage" className="border-b border-border-subtle bg-white">
      <div className="container-x flex flex-wrap items-center justify-center gap-x-7 gap-y-2.5 py-4">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-600">
          Catalogue coverage
        </span>
        <span className="hidden h-3.5 w-px bg-ink-200 sm:block" aria-hidden />
        {brands.map((b) => (
          <span
            key={b.slug}
            className="text-[12.5px] font-bold tracking-wide text-ink-400 transition-colors hover:text-ink-700"
          >
            {b.name}
          </span>
        ))}
      </div>
    </section>
  );
}

const audiences = [
  {
    icon: Building2,
    title: "Workshops & garages",
    body: "Order for the bay with fitment records you can show the customer. Exact part-number search ends the guesswork on the first call.",
  },
  {
    icon: Store,
    title: "Parts dealers & retailers",
    body: "Source against supplier-accurate names and part numbers — every record shows what is verified and what still needs confirmation.",
  },
  {
    icon: Truck,
    title: "Fleet & logistics operators",
    body: "Keep vehicles on the road with documented compatibility checks and a manual review desk for uncertain matches.",
  },
  {
    icon: Users,
    title: "Mechanic networks & field techs",
    body: "Search by vehicle or part number from anywhere, then route open questions straight to the verification desk.",
  },
];

/**
 * B2B positioning band — who the catalogue is built for.
 * Sits on the dark ink palette with gold accents to read as the
 * premium "trade" moment of the homepage.
 */
export function TradeBuyers() {
  return (
    <section className="relative overflow-hidden bg-ink-950 py-14 text-white md:py-20">
      <div className="speed-stripes absolute inset-y-0 right-0 w-1/3 opacity-30" aria-hidden />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="For trade buyers"
          title="Built for the businesses that keep Nigeria moving"
          description="Pluck Automobile is a B2B parts catalogue — quote-led pricing, documented fitment status and a verification desk behind every uncertain record."
          action={
            <ButtonLink href="/account/signup" variant="gold">
              Open a trade account <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
          className="[&_h2]:text-white [&_p]:text-ink-300 [&_.text-gold-600]:text-gold-400"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map((a, i) => (
            <motion.div
              key={a.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className="rounded-2xl border border-ink-700 bg-ink-900/60 p-5 transition hover:-translate-y-1 hover:border-gold-500/60 hover:bg-ink-900"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-900 text-gold-300">
                <a.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-[15px] font-bold text-white">{a.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-300">{a.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
