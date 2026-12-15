import { ProductCard } from "@/components/products/product-card";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/feedback";
import { getFeaturedProducts, getRecentProducts, vehicleModels, vehicleMakes, getProductsForVehicle } from "@/lib/catalogue";
import Link from "next/link";
import { ArrowRight, Car, History, Sparkles } from "lucide-react";

export function FeaturedProducts() {
  // Exactly four so the desktop grid forms one balanced row (no orphan card).
  const products = getFeaturedProducts(4);
  return (
    <section className="bg-surface-warm py-14 md:py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="From the catalogue"
          title="Featured Products"
          description="Supplier records surfaced from the verified Keyjoint register — names and part numbers preserved verbatim, verification status shown on every card. Unverified details are flagged, never guessed."
          action={
            <ButtonLink href="/shop" variant="outline">
              View full catalogue <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
        />
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function RecentlyAdded() {
  // Complement the featured row: exclude already-featured records so the two
  // homepage sections never show the same products twice.
  const products = getRecentProducts(9)
    .filter((p) => !p.featured)
    .slice(0, 4);
  if (products.length === 0) return null;
  return (
    <section className="container-x py-14 md:py-20">
      <SectionHeading
        eyebrow="Fresh records"
        title="Recently Added"
        description="The latest supplier records added to the Pluck Automobile catalogue."
        action={
          <Link
            href="/shop?sort=newest"
            className="group inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800"
          >
            See all new arrivals
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} compact />
        ))}
      </div>
    </section>
  );
}

export function PopularModels() {
  const prioritised = ["tiggo", "arrizo5", "s5", "vigus", "hs5", "a5"];
  const models = prioritised
    .map((slug) => vehicleModels.find((m) => m.slug === slug))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <section className="bg-ink-950 py-14 text-white md:py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="Vehicle-first discovery"
          title="Popular Vehicle Models"
          description="Start from your vehicle and see the parts recorded against it."
          action={
            <ButtonLink
              href="/vehicles"
              variant="gold"
            >
              <Car className="h-4 w-4" /> Find Parts for My Vehicle
            </ButtonLink>
          }
          className="[&_h2]:text-white [&_p]:text-ink-300 [&_.text-gold-600]:text-gold-400"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {models.map((m) => {
            const make = vehicleMakes.find((mk) => mk.slug === m.makeSlug);
            const count = getProductsForVehicle(m.makeSlug, m.slug).length;
            return (
            <Link
              key={m.slug}
              href={`/vehicles/${m.makeSlug}/${m.slug}`}
              className="group overflow-hidden rounded-xl border border-ink-700 bg-ink-900/60 transition hover:border-gold-500/60 hover:bg-ink-900"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-ink-950">
                <img
                  src={`/vehicles/${m.makeSlug}-${m.slug}.jpg`}
                  alt=""
                  aria-hidden
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/75 via-transparent to-transparent" />
              </div>
              <div className="p-4">
                <span className="text-[10.5px] font-bold uppercase tracking-widest text-gold-400">
                  {make?.name}
                </span>
                <p className="mt-1 font-display text-[15px] font-bold text-white group-hover:text-gold-300">
                  {m.name}
                </p>
                <p className="mt-2 text-[11.5px] text-ink-400">
                  {count} {count === 1 ? "record" : "records"} in catalogue
                </p>
              </div>
            </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function HowOrderingWorks() {
  const steps = [
    {
      title: "Find the part",
      body: "Search by part number, product name or vehicle. Exact part-number matches rank first.",
      icon: Sparkles,
    },
    {
      title: "Verify fitment",
      body: "Check the compatibility status on each product, or send us your vehicle details for manual verification.",
      icon: Car,
    },
    {
      title: "Confirm & order",
      body: "Verified-price items go straight to checkout. Unverified items go through availability & price confirmation first.",
      icon: History,
    },
  ];
  return (
    <section id="ordering" className="container-x scroll-mt-28 py-14 md:py-20">
      <SectionHeading
        eyebrow="Simple by design"
        title="How Ordering Works"
        align="center"
        description="A checkout flow built for Nigerian buyers — transparent about what's verified and what still needs confirmation."
      />
      <ol className="grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="surface-card relative p-6">
            <span className="absolute right-5 top-4 font-display text-5xl font-extrabold text-brand-500/15">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <s.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-ink-950">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.body}</p>
          </li>
        ))}
      </ol>

      {/* Trade conversion bar */}
      <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-warm px-6 py-5 text-center md:flex-row md:text-left">
        <p className="text-sm leading-relaxed text-ink-600">
          <span className="font-display font-extrabold text-ink-900">Buying for a business?</span>{" "}
          Get verified for trade ordering, quote-led pricing and a dedicated verification desk.
        </p>
        <div className="flex shrink-0 flex-wrap justify-center gap-3">
          <ButtonLink href="/account/signup" variant="primary" size="sm">
            Open a trade account
          </ButtonLink>
          <ButtonLink href="/contact" variant="outline" size="sm">
            Request a quote
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
