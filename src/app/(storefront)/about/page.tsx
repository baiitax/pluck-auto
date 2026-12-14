import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/feedback";
import { siteConfig } from "@/config/site";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Car, Search, ShieldCheck, Wrench } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "Pluck Automobile is an independent Nigerian automotive spare-parts company helping drivers find, verify and order the right parts.",
  alternates: { canonical: "/about" },
};

const principles = [
  {
    icon: Search,
    title: "Accuracy over guesswork",
    body: "Supplier product names and part numbers are preserved verbatim. Missing specifications stay missing — flagged for verification instead of invented.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent verification status",
    body: "Every fitment, price and image carries its verification status. Approximate matches are never presented as confirmed compatibility.",
  },
  {
    icon: Car,
    title: "Vehicle-first discovery",
    body: "We start from your vehicle — make, model, year and engine — because that's how drivers actually think about spare parts.",
  },
  {
    icon: Wrench,
    title: "Independent & supplier-connected",
    body: "Pluck Automobile operates this storefront independently. Keyjoint is an initial product-data reference and potential supplier.",
  },
];

export default function AboutPage() {
  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">About</span>
        </nav>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
          {siteConfig.tagline}
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Spare-parts sourcing built on verification
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-600 md:text-base">
          Pluck Automobile is an independent Nigerian automotive spare-parts company. We help
          drivers find the right part, verify that it fits, and order it conveniently — starting
          with Chery Tiggo and a wider verified supplier catalogue for discovery across JAC, JMC,
          HONGQI and more.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/shop">Explore Spare Parts</ButtonLink>
          <ButtonLink href="/vehicles" variant="outline">
            Find Parts for My Vehicle
          </ButtonLink>
        </div>
      </header>

      <section className="mt-14">
        <SectionHeading
          eyebrow="How we work"
          title="Our principles"
          description="The rules that shape every product record on this storefront."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="surface-card p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 flex items-center gap-2 font-display text-base font-bold text-ink-950">
                {p.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="ordering" className="mt-14 scroll-mt-28 rounded-2xl bg-ink-950 p-7 text-white md:p-10">
        <h2 className="font-display text-xl font-extrabold md:text-2xl">What we don&apos;t claim</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-300">
          We don&apos;t claim authorized dealership status, genuine-OEM status or warranty
          guarantees that haven&apos;t been confirmed for a specific SKU. We don&apos;t claim a
          supplier API integration that isn&apos;t live. When something isn&apos;t verified yet, we
          say so plainly — and route it through manual verification.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["Verified records", "Prices, fitment and images confirmed at source."],
            ["Awaiting verification", "Incomplete supplier records, clearly flagged."],
            ["Manual review", "Uncertain matches handled by our team."],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/12 bg-white/5 p-4">
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-gold-300">
                <BadgeCheck className="h-4 w-4" /> {k}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-300">{v}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <SectionHeading eyebrow="Get started" title="Ready to find your part?" align="center" />
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop" size="lg">
            Browse the catalogue
          </ButtonLink>
          <ButtonLink href="/contact#verification" size="lg" variant="gold">
            Request part verification
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
