import { brands } from "@/data/catalogue";
import { getCatalogueProducts, getMake, vehicleMakes } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Vehicle Brands",
  description:
    "Spare parts by vehicle brand — CHERY, JAC, JMC, HONGQI, GEELY, MG, CHANGAN, BYD, BAIC, GWM, SAIC and FOTON.",
  alternates: { canonical: "/brands" },
};

function monogram(name: string) {
  return name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
}

export default function BrandsPage() {
  const products = getCatalogueProducts();
  const recordCount = products.length;
  const supportedMakes = vehicleMakes.filter((m) => getMake(m.slug)).length;
  const liveBrands = brands.filter((b) => products.some((p) => p.brandSlug === b.slug)).length;

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="mb-8 max-w-2xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Brands</span>
        </nav>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
          Verified supplier catalogue
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Vehicle Brands
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
          Brands carried by the verified supplier catalogue. Model-level coverage grows as records
          are confirmed.
        </p>

        {/* Coverage stats */}
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 rounded-xl border border-border-subtle bg-surface px-5 py-4">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Brands</dt>
            <dd className="font-display text-xl font-extrabold text-ink-950">{brands.length}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
              With live records
            </dt>
            <dd className="font-display text-xl font-extrabold text-brand-700">{liveBrands}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
              Product records
            </dt>
            <dd className="font-display text-xl font-extrabold text-ink-950">{recordCount}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
              Vehicle makes covered
            </dt>
            <dd className="font-display text-xl font-extrabold text-gold-600">{supportedMakes}</dd>
          </div>
        </dl>
      </header>

      <div className="grid grid-cols-1 gap-3.5 min-[440px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {brands.map((b) => {
          const count = products.filter((p) => p.brandSlug === b.slug).length;
          const hasVehicle = Boolean(getMake(b.slug));
          const live = count > 0;
          return (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-white p-5 shadow-card transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-card-hover"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-900 font-display text-base font-extrabold tracking-wide text-white shadow-sm transition group-hover:from-gold-500 group-hover:to-gold-600 group-hover:text-ink-950">
                {monogram(b.name)}
              </span>
              <span className="mt-3.5 block font-display text-lg font-extrabold tracking-tight text-ink-950 group-hover:text-brand-700">
                {b.name}
              </span>

              <span
                className={`mt-2 w-fit rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${
                  live
                    ? "bg-brand-50 text-brand-700"
                    : hasVehicle
                      ? "bg-gold-50 text-gold-700"
                      : "bg-ink-100 text-ink-500"
                }`}
              >
                {live
                  ? `${count} record${count === 1 ? "" : "s"} live`
                  : hasVehicle
                    ? "Vehicle supported"
                    : "Coverage pending"}
              </span>

              <p className="mt-2 text-[12.5px] leading-snug text-ink-500">
                {live
                  ? "Supplier-verified parts available now."
                  : hasVehicle
                    ? "Vehicle supported — parts being catalogued."
                    : "New records are added once the supplier register confirms them."}
              </p>

              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gold-600">
                View range
                <ArrowUpRight className="h-3 w-3 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* CTA band */}
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950">
            <Search className="h-4.5 w-4.5 text-brand-600" /> Prefer to search by part number?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Type any part number into the shop search — exact matches rank first, with fitment
            status shown on every result.
          </p>
          <Link
            href="/shop"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-brand-700"
          >
            Open the catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="rounded-2xl bg-ink-950 p-6 text-white">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold">
            <BadgeCheck className="h-4.5 w-4.5 text-gold-400" /> Don&apos;t see your brand?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            Send a part verification request with your vehicle and existing part number — we check
            the supplier register manually and never invent catalogue entries.
          </p>
          <Link
            href="/contact#verification"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-5 py-2.5 text-[13px] font-extrabold text-ink-950 transition hover:bg-gold-400"
          >
            Request a verification <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
