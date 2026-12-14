import { ProductCard } from "@/components/products/product-card";
import { EmptyState } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { getCategory } from "@/lib/catalogue";
import { applyFilters, allProducts } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} Spare Parts`,
    description: category.description,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Params) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  const { items } = applyFilters(allProducts(), { category: slug, includeUnpublished: true });

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-ink-400">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/categories" className="hover:text-brand-700">Categories</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-ink-600">{category.name}</span>
      </nav>

      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
            {category.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            {category.description} · {items.length} {items.length === 1 ? "record" : "records"}
          </p>
        </div>
        <ButtonLink href={`/shop?category=${category.slug}`} variant="outline">
          Filter in catalogue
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
          title="No products in this category yet"
          description="Records are added as supplier data is verified. Browse the full catalogue in the meantime."
          action={<ButtonLink href="/shop">Browse all products</ButtonLink>}
        />
      )}
    </div>
  );
}
