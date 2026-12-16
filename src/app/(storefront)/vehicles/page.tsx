import { ProductCard } from "@/components/products/product-card";
import { EmptyState } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { VehicleSelector } from "@/components/vehicle-finder/vehicle-selector";
import { getMake, getModel, getProductsForVehicle, vehicleModels } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { Car, ShieldQuestion, Wrench, CheckCircle2, AlertTriangle, ClipboardCheck, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Find Parts for My Vehicle",
  description:
    "Select your vehicle make, model, year and engine to see spare parts recorded against it — with fitment verification status on every result.",
  alternates: { canonical: "/vehicles" },
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const makeSlug = pick("make");
  const modelSlug = pick("model");
  const year = pick("year");
  const engine = pick("engine");

  const make = makeSlug ? getMake(makeSlug) : undefined;
  const model = modelSlug ? getModel(modelSlug) : undefined;
  const results = makeSlug ? getProductsForVehicle(makeSlug, modelSlug) : [];

  // Quick links to models that actually have catalogue records.
  const preferred = ["tiggo", "arrizo5", "s5", "vigus", "jim-remax", "hs5", "a5"];
  const withRecords = vehicleModels.filter(
    (m) => getProductsForVehicle(m.makeSlug, m.slug).length > 0,
  );
  const popular = [
    ...preferred
      .map((slug) => withRecords.find((m) => m.slug === slug))
      .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    ...withRecords.filter((m) => !preferred.includes(m.slug)),
  ].slice(0, 8);

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="mb-8 max-w-2xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Vehicle Finder</span>
        </nav>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
          Vehicle compatibility assistant
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Find Parts for My Vehicle
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
          Choose your vehicle to see the parts recorded against it. Results show their fitment
          verification status — approximate matches are never presented as confirmed compatibility.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[420px_1fr] lg:items-start">
        <div className="lg:sticky lg:top-28">
          <VehicleSelector />
          <div className="mt-5 rounded-2xl border border-dashed border-ink-200 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-ink-900">
              <ShieldQuestion className="h-4 w-4 text-gold-600" /> Manual verification workflow
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
              If your vehicle isn&apos;t listed, or you&apos;re unsure about a match, submit a part
              request with your vehicle details and existing part number. Our team reviews each
              request manually.
            </p>
            <ButtonLink href="/contact#verification" size="sm" className="mt-3.5">
              <Wrench className="h-4 w-4" /> Submit a part request
            </ButtonLink>
          </div>
        </div>

        <div>
          {!makeSlug ? (
            <>
              <EmptyState
                icon={<Car className="h-10 w-10" />}
                title="Select your vehicle to begin"
                description="Pick a manufacturer, then a model. We'll show only the parts that have fitment records for that combination — or tell you honestly when the record is incomplete."
              />
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-border-subtle bg-white p-5 shadow-card">
                  <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-ink-900">
                    <Car className="h-4 w-4 text-brand-600" /> Vehicles with live records
                  </h2>
                  <p className="mt-1.5 text-[13px] text-ink-500">
                    Jump straight to a model that already has fitment records in the catalogue.
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {popular.map((m) => {
                      const count = getProductsForVehicle(m.makeSlug, m.slug).length;
                      return (
                        <Link
                          key={m.slug}
                          href={`/vehicles/${m.makeSlug}/${m.slug}`}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-ink-200 bg-surface px-3.5 py-3 transition hover:border-brand-500 hover:bg-brand-50"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-bold text-ink-800 group-hover:text-brand-700">
                              {getMake(m.makeSlug)?.name} {m.name}
                            </span>
                            <span className="block text-[11px] font-semibold text-ink-400">
                              {count} {count === 1 ? "record" : "records"}
                            </span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-2xl border border-border-subtle bg-white p-5 shadow-card">
                  <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-ink-900">
                    <ClipboardCheck className="h-4 w-4 text-gold-600" /> What you&apos;ll see
                  </h2>
                  <ul className="mt-3 space-y-3 text-[13px] leading-relaxed text-ink-500">
                    <li className="flex gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      Fitment status on every record — confirmed, approximate or unverified.
                    </li>
                    <li className="flex gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                      Honest gaps: we never invent matches for combinations without records.
                    </li>
                    <li className="flex gap-2.5">
                      <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      Can&apos;t see your part? Send a verification request and our team
                      confirms it manually.
                    </li>
                  </ul>
                  <div className="mt-4 rounded-xl border border-dashed border-ink-200 bg-ink-50/60 p-3.5 text-[12.5px] leading-relaxed text-ink-500">
                    Not sure which engine code you have? Submit the request anyway — we verify
                    fitment manually before anything is quoted.
                  </div>
                </div>
              </div>
            </>
          ) : results.length === 0 ? (
            <EmptyState
              icon={<Car className="h-10 w-10" />}
              title={`No catalogue records for ${make?.name ?? makeSlug}${model ? ` ${model.name}` : ""} yet`}
              description="We don't invent matches. Submit a part request with your vehicle details and we'll confirm what's available for it."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <ButtonLink href="/contact#verification">Request parts for this vehicle</ButtonLink>
                  <ButtonLink href="/vehicles" variant="outline">
                    Change vehicle
                  </ButtonLink>
                </div>
              }
            />
          ) : (
            <>
              {/* Vehicle identity card */}
              <div className="mb-5 overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-card">
                <div className="flex flex-wrap items-start gap-3 bg-ink-950 px-4 py-3.5 text-white md:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-gold-400">
                    <Car className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-widest text-gold-400/90">
                      Showing results for
                    </p>
                    <p className="mt-0.5 truncate font-display text-base font-extrabold tracking-tight md:text-lg">
                      {make?.name} {model?.name}
                    </p>
                  </div>
                  <Link
                    href="/vehicles"
                    className="rounded-full border border-white/25 px-3.5 py-1.5 text-[12px] font-bold text-white transition hover:bg-white/10"
                  >
                    Change vehicle
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-4 py-3 md:px-5">
                  {year && (
                    <span className="rounded-full border border-ink-200 bg-surface px-3 py-1 text-[12px] font-bold text-ink-600">
                      Year {year}
                    </span>
                  )}
                  {engine && (
                    <span className="rounded-full border border-ink-200 bg-surface px-3 py-1 text-[12px] font-bold text-ink-600">
                      {engine}
                    </span>
                  )}
                  <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-[12px] font-bold text-brand-800">
                    {results.length} {results.length === 1 ? "record" : "records"}
                  </span>
                  <Link
                    href="/contact#verification"
                    className="ml-auto text-[12.5px] font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900"
                  >
                    can&apos;t see your part? request verification
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                {results.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
