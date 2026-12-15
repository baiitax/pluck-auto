"use client";

import { ButtonLink } from "@/components/ui/button";
import { SearchBar } from "@/components/search/search-bar";
import { categories, vehicleModels } from "@/data/catalogue";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Search, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const stats = [
  { value: `${categories.length}`, label: "subsystem categories" },
  { value: `${vehicleModels.length}`, label: "vehicle models covered" },
  { value: "Quote-led", label: "trade pricing in ₦" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-950 pt-16 md:pt-[72px]">
      {/* Background */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-suv.jpg"
          alt="Modern Chinese SUV in a premium automotive workshop"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/88 to-ink-950/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/40" />
        <div className="speed-stripes absolute inset-y-0 right-0 w-1/3 opacity-40" aria-hidden />
      </div>

      <div className="container-x relative py-14 md:py-20 lg:py-24">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-gold-300">
              <BadgeCheck className="h-3.5 w-3.5" />
              B2B spare-parts sourcing · Nigeria
            </span>

            <h1 className="mt-5 font-display text-[2.4rem] font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              Find the Right Parts.
              <br />
              <span className="bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 bg-clip-text text-transparent">
                Keep Moving.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200 md:text-base">
              The B2B parts catalogue for Nigerian workshops, parts dealers and fleets — search by
              part number, match parts to your vehicle, and order against documented fitment
              verification. No guessed specs. No invented prices.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 max-w-xl"
          >
            <SearchBar large />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-7 flex flex-col gap-3 sm:flex-row"
          >
            <ButtonLink href="/shop" size="lg" variant="gold">
              <Search className="h-4.5 w-4.5" /> Explore Spare Parts
            </ButtonLink>
            <ButtonLink
              href="/vehicles"
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:border-white/60 hover:bg-white/15"
            >
              <Wrench className="h-4.5 w-4.5" /> Find Parts for My Vehicle
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-4 text-[13px] text-ink-300"
          >
            Buying for a business?{" "}
            <Link
              href="/account/signup"
              className="font-bold text-gold-300 underline-offset-4 transition hover:text-gold-200 hover:underline"
            >
              Open a trade account →
            </Link>
          </motion.p>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.36 }}
            className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6"
          >
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="font-display text-lg font-extrabold text-gold-300">{s.value}</dt>
                <dd className="text-[12px] uppercase tracking-wider text-ink-300">{s.label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>

      {/* Wave divider */}
      <div className="relative h-10 bg-surface md:h-14" aria-hidden>
        <div className="absolute -top-px left-0 right-0 h-16 bg-ink-950 [clip-path:ellipse(75%_100%_at_50%_0%)]" />
      </div>
    </section>
  );
}
