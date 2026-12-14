import { ProductCard } from "@/components/products/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { getBrand, getMake, getModelsForMake, applyFilters, allProducts } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Wrench } from "lucide-react";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrand(slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: `${brand.name} Spare Parts`,
    description: `Browse spare parts for ${brand.name} vehicles with fitment verification status on every record.`,
    alternates: { canonical: `/brands/${brand.slug}` },
  };
}

export default async function BrandPage({ params }: Params) {
  const { slug } = await params;
  const brand = getBrand(slug);
  if (!brand) notFound();

  const { items } = applyFilters(allProducts(), { brand: slug, includeUnpublished: true });
  const make = getMake(slug);
  const models = make ? getModelsForMake(make.slug) : [];

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-ink-400">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/brands" className="hover:text-brand-700">Brands</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-ink-600">{brand.name}</span>
      </nav>

      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap gap-2">
            <Badge tone="dark">{brand.name}</Badge>
            {items.length > 0 && <Badge tone="green">{items.length} records</Badge>}
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
            {brand.name} Spare Parts
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            {items.length > 0
              ? "Product records listed under this brand. Fitment status is shown on every result."
              : "No product records published under this brand yet — vehicle coverage is being catalogued."}
          </p>
          {models.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {models.map((m) => (
                <Link
                  key={m.slug}
                  href={`/vehicles/${m.makeSlug}/${m.slug}`}
                  className="rounded-full border border-ink-200 bg-white px-3.5 py-1.5 text-[12.5px] font-bold text-ink-700 transition hover:border-brand-400 hover:text-brand-700"
                >
                  {m.name}
                </Link>
              ))}
            </div>
          )}
        </div>
        <ButtonLink href="/contact#verification">
          <Wrench className="h-4 w-4" /> Request a {brand.name} part
        </ButtonLink>
      </header>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={`No ${brand.name} records published yet`}
          description="Supplier records for this brand are still being verified. Submit a part request and we'll check the register for you."
          action={<ButtonLink href="/contact#verification">Submit a part request</ButtonLink>}
        />
      )}
    </div>
  );
}
