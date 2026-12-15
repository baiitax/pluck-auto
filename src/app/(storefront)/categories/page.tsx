import { categories } from "@/data/catalogue";
import { getCatalogueProducts } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Product Categories",
  description:
    "Browse Pluck Automobile spare-parts categories — engine components, suspension, brakes, electrical, transmission, body parts, filters and engine repair kits.",
  alternates: { canonical: "/categories" },
};

export default function CategoriesPage() {
  const products = getCatalogueProducts();

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <header className="mb-8 max-w-2xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Categories</span>
        </nav>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          Product Categories
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
          Eight core systems, organised the way workshops and drivers search for parts.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => {
          const count = products.filter((p) => p.categorySlug === c.slug).length;
          return (
            <Link
              key={c.slug}
              href={`/categories/${c.slug}`}
              className="group overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-card-hover"
            >
              <div className="relative aspect-[8/5] overflow-hidden bg-ink-950">
                { }
                <img
                  src={`/categories/${c.slug}.jpg`}
                  alt=""
                  aria-hidden
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-ink-950 group-hover:text-brand-700">
                    {c.name}
                  </h2>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:text-brand-700" />
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">{c.description}</p>
                <p className="mt-3 text-[11.5px] font-bold uppercase tracking-wider text-gold-600">
                  {count} {count === 1 ? "record" : "records"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
