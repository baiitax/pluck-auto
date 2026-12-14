import { ProductCard } from "@/components/products/product-card";
import { EmptyState } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { VehicleSelector } from "@/components/vehicle-finder/vehicle-selector";
import { getMake, getModel, getProductsForVehicle } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { Car, ShieldQuestion, Wrench } from "lucide-react";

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
            <EmptyState
              icon={<Car className="h-10 w-10" />}
              title="Select your vehicle to begin"
              description="Pick a manufacturer, then a model. We'll show only the parts that have fitment records for that combination — or tell you honestly when the record is incomplete."
            />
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
              <div className="mb-5 rounded-2xl border border-border-subtle bg-white p-4 md:p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-ink-400">
                  Showing results for
                </p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink-950">
                  {make?.name} {model?.name}
                  {year && <span className="text-ink-500"> · {year}</span>}
                  {engine && <span className="text-ink-500"> · {engine}</span>}
                </p>
                <p className="mt-1.5 text-[13px] text-ink-500">
                  {results.length} {results.length === 1 ? "record" : "records"} ·{" "}
                  <Link href="/contact#verification" className="font-semibold text-brand-700 underline">
                    can&apos;t see your part? request verification
                  </Link>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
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
