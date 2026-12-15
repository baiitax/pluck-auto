"use client";

import { SectionHeading } from "@/components/ui/feedback";
import { categories } from "@/data/catalogue";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

export function CategoryGrid() {
  return (
    <section className="container-x py-14 md:py-20">
      <SectionHeading
        eyebrow="Browse by system"
        title="Featured Categories"
        description="Eight core systems, organised the way workshops and drivers actually search for parts."
        action={
          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800"
          >
            All categories
            <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
        {categories.map((category, i) => (
          <motion.div
            key={category.slug}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4, delay: (i % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href={`/categories/${category.slug}`}
              className="group relative block overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-ink-950 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
            >
              <div className="relative aspect-[8/5] overflow-hidden">
                { }
                <img
                  src={`/categories/${category.slug}.jpg`}
                  alt=""
                  aria-hidden
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-transparent to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/95 via-ink-950/70 to-transparent px-3.5 pb-3.5 pt-12">
                <h3 className="font-display text-[14.5px] font-bold leading-tight text-white">
                  {category.name}
                </h3>
                <p className="mt-1 line-clamp-2 hidden text-[11.5px] leading-snug text-ink-300 sm:block">
                  {category.description}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gold-400">
                  Explore <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
