import { brands } from "@/data/catalogue";
import { getCatalogueProducts, getMake } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Vehicle Brands",
  description:
    "Spare parts by vehicle brand — CHERY, JAC, JMC, HONGQI, GEELY, MG, CHANGAN, BYD, BAIC, GWM, SAIC and FOTON.",
  alternates: { canonical: "/brands" },
};

export default function BrandsPage() {
  const products = getCatalogueProducts();

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="mb-8 max-w-2xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Brands</span>
        </nav>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Vehicle Brands
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
          Brands carried by the verified supplier catalogue. Model-level coverage grows as records
          are confirmed.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {brands.map((b) => {
          const count = products.filter((p) => p.brandSlug === b.slug).length;
          const hasVehicle = Boolean(getMake(b.slug));
          return (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}`}
              className="group relative overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-white p-5 shadow-card transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-card-hover"
            >
              <span className="font-display text-lg font-extrabold tracking-tight text-ink-950 group-hover:text-brand-700">
                {b.name}
              </span>
              <p className="mt-1.5 text-[12.5px] text-ink-500">
                {count > 0
                  ? `${count} product ${count === 1 ? "record" : "records"}`
                  : hasVehicle
                    ? "Vehicle supported — parts being catalogued"
                    : "Catalogue coverage pending"}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gold-600">
                View <ArrowUpRight className="h-3 w-3" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
