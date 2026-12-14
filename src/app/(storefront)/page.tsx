import { Hero } from "@/components/homepage/hero";
import { CategoryGrid } from "@/components/homepage/category-grid";
import {
  FeaturedProducts,
  HowOrderingWorks,
  PopularModels,
  RecentlyAdded,
} from "@/components/homepage/product-sections";
import {
  Newsletter,
  SupportSection,
  VerificationAssist,
  WhyPluck,
} from "@/components/homepage/info-sections";
import { VehicleSelector } from "@/components/vehicle-finder/vehicle-selector";
import { SectionHeading } from "@/components/ui/feedback";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_SITE_NAME ?? "Pluck Automobile"} — Find the Right Parts. Keep Moving.`,
  description:
    "Shop verified spare parts in Nigeria. Search by part number, match parts to your Chery Tiggo, JAC, JMC or Hongqi vehicle and order with fitment verification support.",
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

      <CategoryGrid />
      <FeaturedProducts />

      <section className="container-x py-4">
        <div className="grid gap-6 rounded-2xl border border-border-subtle bg-gradient-to-r from-surface-warm to-white p-6 md:grid-cols-3 md:p-8">
          {[
            {
              k: "Chery Tiggo first",
              v: "Our initial focus vehicle, with the wider verified supplier catalogue available for discovery.",
            },
            {
              k: "No invented data",
              v: "Missing prices, stock and specs stay missing — flagged for verification instead of fabricated.",
            },
            {
              k: "Supplier-accurate names",
              v: "Original supplier product names and part numbers are preserved exactly as registered.",
            },
          ].map((item) => (
            <div key={item.k}>
              <p className="font-display text-sm font-extrabold uppercase tracking-wide text-brand-800">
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
