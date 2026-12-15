import { ProductCard } from "@/components/products/product-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { getMake, getModel, getProductsForVehicle, getVariantsForModel } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Wrench } from "lucide-react";

type Params = { params: Promise<{ make: string; model: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { make, model } = await params;
  const makeRow = getMake(make);
  const modelRow = getModel(model);
  if (!makeRow || !modelRow) return { title: "Vehicle not found" };
  const title = `${makeRow.name} ${modelRow.name} Spare Parts`;
  return {
    title,
    description: `Browse spare parts with fitment records for the ${makeRow.name} ${modelRow.name}. Fitment verification status shown on every result.`,
    alternates: { canonical: `/vehicles/${make}/${model}` },
  };
}

export default async function VehicleModelPage({ params }: Params) {
  const { make, model } = await params;
  const makeRow = getMake(make);
  const modelRow = getModel(model);
  if (!makeRow || !modelRow || modelRow.makeSlug !== make) notFound();

  const results = getProductsForVehicle(make, model);
  const variants = getVariantsForModel(model);

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <Link
        href="/vehicles"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Vehicle finder
      </Link>

      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="dark">{makeRow.name}</Badge>
            <Badge tone="green">Vehicle catalogue</Badge>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
            {makeRow.name} {modelRow.name} Spare Parts
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500">
            Parts with fitment records for the {makeRow.name} {modelRow.name}. Fitment status is
            shown on every record — always verify year and engine before ordering.
          </p>
          {variants.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {variants.map((v) => (
                <span
                  key={v.slug}
                  className="rounded-full border border-ink-200 bg-white px-3 py-1 font-mono text-[11.5px] text-ink-600"
                >
                  {[v.engine, v.engineCode].filter(Boolean).join(" / ") || "variant pending"}
                </span>
              ))}
            </div>
          )}
        </div>
        <ButtonLink href="/contact#verification">
          <Wrench className="h-4 w-4" /> Request a part for this vehicle
        </ButtonLink>
      </header>

      <div className="relative mb-8 overflow-hidden rounded-2xl border border-border-subtle bg-ink-950 shadow-card">
        <div className="relative aspect-[16/7] w-full">
          <img
            src={`/vehicles/${make}-${model}.jpg`}
            alt={`${makeRow.name} ${modelRow.name} — representative vehicle visual`}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-gold-400">
                Vehicle visual
              </p>
              <p className="mt-1 font-display text-lg font-bold text-white">
                {makeRow.name} {modelRow.name}
              </p>
            </div>
            <p className="hidden text-[11.5px] text-ink-300 sm:block">
              Representative image — confirm exact trim when requesting parts
            </p>
          </div>
        </div>
      </div>

      {results.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {results.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No parts recorded for this model yet"
          description={`The catalogue has no fitment records for the ${makeRow.name} ${modelRow.name} at the moment. Submit a part request and we'll check availability against the supplier register.`}
          action={
            <ButtonLink href="/contact#verification">Submit a part request</ButtonLink>
          }
        />
      )}
    </div>
  );
}
