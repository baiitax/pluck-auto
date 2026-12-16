"use client";

import { ButtonLink } from "@/components/ui/button";
import { SearchBar } from "@/components/search/search-bar";
import { categories, vehicleModels } from "@/data/catalogue";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import { ArrowRight, BadgeCheck, Check, Circle, HelpCircle, Search, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

const stats = [
  { value: `${categories.length}`, label: "subsystem categories" },
  { value: `${vehicleModels.length}`, label: "vehicle models covered" },
  { value: "Quote-led", label: "trade pricing in ₦" },
];

const statsContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.42 } },
};

const statsItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  // Scroll progress: 0 while the hero fills the viewport, 1 once it has
  // scrolled fully past. Background lags behind, content drifts a touch
  // faster, and the floating card/pill ride their own depth planes.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const pillY = useTransform(scrollYProgress, [0, 1], [0, -92]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-ink-950 pt-16 md:pt-[72px]"
    >
      {/* Photo layer — parallax lag + slow ken-burns drift */}
      <div className="absolute inset-x-0 -top-[15%] -bottom-[15%]">
        <motion.div
          className="absolute inset-0"
          style={reduce ? undefined : { y: bgY, scale: bgScale }}
        >
          <Image
            src="/images/hero-suv.jpg"
            alt="Modern Chinese SUV in a premium automotive workshop"
            fill
            priority
            sizes="100vw"
            className="hero-kenburns object-cover object-[70%_center]"
          />
        </motion.div>
      </div>

      {/* Static compositing layers */}
      <div className="absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/88 to-ink-950/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/40" />
        <div className="absolute -left-32 -top-40 h-[440px] w-[440px] rounded-full bg-gold-500/15 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.05] [-webkit-mask-image:linear-gradient(to_bottom,black_10%,transparent_90%)] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black_10%,transparent_90%)]" />
        <div className="speed-stripes absolute inset-y-0 right-0 w-1/3 opacity-40" />
        <div className="hero-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/12 to-transparent" />
      </div>

      <div className="container-x relative py-14 md:py-20 lg:py-24">
        <motion.div
          className="max-w-2xl"
          style={reduce ? undefined : { y: contentY }}
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOut }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-gold-300">
              <BadgeCheck className="h-3.5 w-3.5" />
              B2B spare-parts sourcing · Nigeria
            </span>

            <h1 className="mt-5 font-display text-[2.4rem] font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              Find the Right Parts.
              <br />
              <motion.span
                className="text-gold-shimmer inline-block"
                initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, delay: 0.18, ease: easeOut }}
              >
                Keep Moving.
              </motion.span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200 md:text-base">
              The B2B parts catalogue for Nigerian workshops, parts dealers and fleets — search by
              part number, match parts to your vehicle, and order against documented fitment
              verification. No guessed specs. No invented prices.
            </p>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: easeOut }}
            className="mt-7 max-w-xl"
          >
            <SearchBar large />
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22, ease: easeOut }}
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
            initial={reduce ? false : { opacity: 0 }}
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
            variants={statsContainer}
            initial={reduce ? false : "hidden"}
            animate="show"
            className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6"
          >
            {stats.map((s) => (
              <motion.div key={s.label} variants={statsItem}>
                <dt className="font-display text-lg font-extrabold text-gold-300">{s.value}</dt>
                <dd className="text-[12px] uppercase tracking-wider text-ink-300">{s.label}</dd>
              </motion.div>
            ))}
          </motion.dl>
        </motion.div>
      </div>

      {/* Floating verification card — its own depth plane (xl+) */}
      <motion.div
        className="pointer-events-none absolute right-[5%] top-[30%] hidden xl:block"
        style={reduce ? undefined : { y: cardY }}
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 44 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.75, delay: 0.7, ease: easeOut }}
        >
          <motion.div
            animate={reduce ? undefined : { y: [0, -12, 0] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-[300px] rounded-[var(--radius-card)] border border-white/15 bg-white/10 p-4 shadow-[var(--shadow-card)] backdrop-blur-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-500 text-ink-950">
                <BadgeCheck className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-extrabold leading-tight text-white">
                  Fitment verification
                </p>
                <p className="text-[11.5px] text-ink-300">Status shown on every product</p>
              </div>
            </div>
            <dl className="mt-3.5 space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-[12.5px] font-bold text-white">
                  <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-brand-500/30 text-brand-300">
                    <Check className="h-3 w-3" />
                  </span>
                  Verified
                </dt>
                <dd className="text-[11px] text-ink-300">documented fitment</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-[12.5px] font-bold text-white">
                  <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-gold-500/25 text-gold-300">
                    <HelpCircle className="h-3 w-3" />
                  </span>
                  Approximate
                </dt>
                <dd className="text-[11px] text-ink-300">confirm model &amp; year</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-[12.5px] font-bold text-white">
                  <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-white/10 text-ink-300">
                    <Circle className="h-3 w-3" />
                  </span>
                  Unverified
                </dt>
                <dd className="text-[11px] text-ink-300">request a quote</dd>
              </div>
            </dl>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Floating part-number pill — nearest depth plane (xl+) */}
      <motion.div
        className="pointer-events-none absolute right-[16%] top-[64%] hidden xl:block"
        style={reduce ? undefined : { y: pillY }}
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.9, ease: easeOut }}
        >
          <motion.div
            animate={reduce ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-[13px] font-bold text-white shadow-[var(--shadow-card)] backdrop-blur-md"
          >
            <Search className="h-3.5 w-3.5 text-gold-300" />
            Search by part number
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Wave divider */}
      <div className="relative h-10 bg-surface md:h-14" aria-hidden>
        <div className="absolute -top-px left-0 right-0 h-16 bg-ink-950 [clip-path:ellipse(75%_100%_at_50%_0%)]" />
      </div>
    </section>
  );
}
