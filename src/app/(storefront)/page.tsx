import { Hero } from "@/components/homepage/hero";
import { CategoryGrid } from "@/components/homepage/category-grid";
import {
  FeaturedProducts,
  HowOrderingWorks,
  PopularModels,
  RecentlyAdded,
} from "@/components/homepage/product-sections";
import { BrandStrip, TradeBuyers } from "@/components/homepage/trade";
import {
  Newsletter,
  SupportSection,
  VerificationAssist,
  WhyPluck,
} from "@/components/homepage/info-sections";
import { VehicleSelector } from "@/components/vehicle-finder/vehicle-selector";
import { SectionHeading } from "@/components/ui/feedback";
import type { Metadata } from "next";
import { BadgeCheck, FileText, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_SITE_NAME ?? "Pluck Automobile"} — Find the Right Parts. Keep Moving.`,
  description:
    "B2B spare-parts catalogue for Nigerian workshops, parts dealers and fleets. Search by part number, match parts to your vehicle and order with documented fitment verification.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* Vehicle discovery */}
      <section className="container-x -mt-4 pb-4 md:-mt-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <div className="pt-8">
            <SectionHeading
              eyebrow="Start with your vehicle"
              title="Search parts that actually fit"
              description="Select your manufacturer, model, year and engine to see the parts recorded against it — with honest fitment status on every result."
            />
            <ul className="space-y-3">
              {[
                "Catalogue-backed make and model combinations only",
                "Engine codes taken from supplier records, never inferred",
                "Uncertain matches route to manual verification",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-sm text-ink-600">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                    ✓
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <VehicleSelector />
        </div>
      </section>

      <BrandStrip />

      <CategoryGrid />
      <FeaturedProducts />
      <TradeBuyers />

      {/* The Pluck standard — buyer-facing trust guarantees */}
      <section className="container-x py-14 md:py-20">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
            The Pluck standard
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
            Transparency you can buy against
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            The discipline behind every record in the catalogue — the reason trade buyers can
            order without second-guessing the data.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              k: "Data you can audit",
              v: "Missing prices, stock and specs stay missing — flagged for verification instead of fabricated.",
            },
            {
              icon: FileText,
              k: "Supplier names preserved",
              v: "Original supplier product names and part numbers are kept exactly as registered.",
            },
            {
              icon: BadgeCheck,
              k: "Fitment status on every record",
              v: "Approximate matches are labelled approximate — never presented as confirmed compatibility.",
            },
          ].map((item) => (
            <div
              key={item.k}
              className="rounded-2xl border border-border-subtle border-t-2 border-t-gold-500 bg-white p-5 shadow-card transition hover:shadow-card-hover"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <item.icon className="h-5 w-5" />
              </span>
              <p className="mt-3.5 font-display text-sm font-extrabold uppercase tracking-wide text-brand-800">
                {item.k}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{item.v}</p>
            </div>
          ))}
        </div>
      </section>

      <WhyPluck />
      <PopularModels />
      <RecentlyAdded />
      <HowOrderingWorks />
      <VerificationAssist />
      <SupportSection />
      <Newsletter />
    </>
  );
}
