import { ProductCard } from "@/components/products/product-card";
import { ShopSearch } from "@/components/catalogue/shop-search";
import {
  ActiveFilters,
  AvailabilityFilterPills,
  CatalogueFilters,
  SortSelect,
} from "@/components/catalogue/catalogue-controls";
import { EmptyState, ProductCardSkeleton } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { applyFilters, getCategory, getBrand, paginate } from "@/lib/catalogue";
import { allProducts } from "@/lib/catalogue";
import { categories } from "@/data/catalogue";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  SearchX,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  ClipboardList,
  Banknote,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Shop Spare Parts",
  description:
    "Browse the Pluck Automobile spare-parts catalogue — search by part number, filter by vehicle make, brand, category and availability. NGN pricing.",
  alternates: { canonical: "/shop" },
};

type SearchParams = Record<string, string | string[] | undefined>;

function pick(params: SearchParams, key: string): string | undefined {
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

/** Windowed page numbers with leading/trailing/interior ellipses. */
function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const sorted = [...new Set([1, total, current, current - 1, current + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const filter = {
    q: pick(sp, "q"),
    category: pick(sp, "category"),
    make: pick(sp, "make"),
    model: pick(sp, "model"),
    brand: pick(sp, "brand"),
    availability: pick(sp, "availability"),
    priceMin: pick(sp, "min") ? Number(pick(sp, "min")) : undefined,
    priceMax: pick(sp, "max") ? Number(pick(sp, "max")) : undefined,
    sort: (pick(sp, "sort") as "relevance" | "newest" | "name-asc" | "name-desc") ?? "relevance",
    page: Number(pick(sp, "page") ?? 1) || 1,
    perPage: 12,
    includeUnpublished: true,
  };

  const { items, total } = applyFilters(allProducts(), filter);
  const pageData = paginate(items, filter.page, filter.perPage);

  const category = filter.category ? getCategory(filter.category) : undefined;
  const brand = filter.brand ? getBrand(filter.brand) : undefined;
  const q = filter.q;

  const buildHref = (page: number) => {
    const next = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => {
      if (typeof v === "string") next.set(k, v);
    });
    next.set("page", String(page));
    return `/shop?${next.toString()}`;
  };

  return (
    <div className="container-x pb-16 pt-24 md:pt-28">
      {/* Page header */}
      <header className="mb-6">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-ink-400">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink-600">Shop</span>
          {category && (
            <>
              <span className="mx-1.5">/</span>
              <span className="font-semibold text-ink-600">{category.name}</span>
            </>
          )}
          {brand && (
            <>
              <span className="mx-1.5">/</span>
              <span className="font-semibold text-ink-600">{brand.name}</span>
            </>
          )}
        </nav>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
              Verified supplier catalogue
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-3xl">
              {q ? `Results for “${q}”` : category ? category.name : brand ? `${brand.name} parts` : "Spare Parts Catalogue"}
            </h1>
            <p className="mt-1.5 text-sm text-ink-500">
              <span className="font-bold text-ink-800">{total}</span>{" "}
              {total === 1 ? "record" : "records"}
              {q && " matching your search"} · prices shown only when supplier-verified
            </p>
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <div className="w-72">
              <Suspense fallback={<div className="skeleton h-11 rounded-full" />}>
                <ShopSearch />
              </Suspense>
            </div>
            <Suspense fallback={null}>
              <SortSelect />
            </Suspense>
          </div>
        </div>

        {/* Trust strip */}
        <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-[12.5px] font-semibold text-ink-600">
          <li className="flex items-center gap-1.5">
            <BadgeCheck className="h-4 w-4 text-brand-600" /> Supplier-verified records only
          </li>
          <li className="flex items-center gap-1.5">
            <ClipboardList className="h-4 w-4 text-brand-600" /> Fitment status on every SKU
          </li>
          <li className="flex items-center gap-1.5">
            <Banknote className="h-4 w-4 text-brand-600" /> NGN pricing · no blind charges
          </li>
        </ul>

        {/* Quick category chips */}
        <nav aria-label="Quick category filters" className="mt-4 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            <Link
              href="/shop"
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold transition",
                !filter.category
                  ? "border-brand-700 bg-brand-800 text-white"
                  : "border-ink-200 bg-white text-ink-600 hover:border-ink-400",
              )}
            >
              All parts
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/shop?category=${c.slug}`}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold transition",
                  filter.category === c.slug
                    ? "border-brand-700 bg-brand-800 text-white"
                    : "border-ink-200 bg-white text-ink-600 hover:border-ink-400",
                )}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <div className="mb-5 flex flex-col gap-3 lg:hidden">
        <Suspense fallback={<div className="skeleton h-11 rounded-full" />}>
          <ShopSearch />
        </Suspense>
        <Suspense fallback={null}>
          <AvailabilityFilterPills />
        </Suspense>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <Suspense fallback={<div className="hidden lg:block"><ProductCardSkeleton /></div>}>
          <CatalogueFilters />
        </Suspense>

        <div>
          <div className="mb-4 hidden lg:block">
            <Suspense fallback={null}>
              <ActiveFilters />
            </Suspense>
          </div>
          <div className="mb-4 lg:hidden">
            <Suspense fallback={null}>
              <ActiveFilters />
            </Suspense>
          </div>

          <Suspense
            fallback={
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            }
          >
            {pageData.items.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {pageData.items.map((product, i) => (
                  <ProductCard key={product.id} product={product} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<SearchX className="h-10 w-10" />}
                title="No matching records"
                description={
                  q
                    ? `Nothing in the catalogue matches “${q}”. We never fabricate results — try a different part number, or ask our team to help locate the part.`
                    : "No products match the selected filters. Try removing a filter or browsing all categories."
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <ButtonLink href="/shop" variant="outline">
                      Clear & browse all
                    </ButtonLink>
                    <ButtonLink href="/contact#verification">Request help finding a part</ButtonLink>
                  </div>
                }
              />
            )}
          </Suspense>

          {pageData.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-8">
              <p className="mb-3 text-center text-[13px] font-semibold text-ink-500">
                Page <span className="text-ink-900">{pageData.page}</span> of{" "}
                {pageData.totalPages} · {total} records
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {pageData.page > 1 ? (
                  <Link
                    href={buildHref(pageData.page - 1)}
                    className="inline-flex h-10 items-center gap-1 rounded-full border border-ink-200 px-4 text-sm font-semibold text-ink-700 transition hover:border-ink-400 hover:bg-ink-50"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1 rounded-full border border-ink-100 px-4 text-sm font-semibold text-ink-300">
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </span>
                )}
                {pageNumbers(pageData.page, pageData.totalPages).map((p, i) =>
                  p === "…" ? (
                    <span key={`gap-${i}`} className="px-1 text-ink-400">
                      …
                    </span>
                  ) : (
                    <Link
                      key={p}
                      href={buildHref(p as number)}
                      aria-current={pageData.page === p ? "page" : undefined}
                      className={cn(
                        "inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition",
                        pageData.page === p
                          ? "bg-brand-800 text-white shadow-card"
                          : "border border-ink-200 text-ink-700 hover:border-ink-400 hover:bg-ink-50",
                      )}
                    >
                      {p}
                    </Link>
                  ),
                )}
                {pageData.page < pageData.totalPages ? (
                  <Link
                    href={buildHref(pageData.page + 1)}
                    className="inline-flex h-10 items-center gap-1 rounded-full border border-ink-200 px-4 text-sm font-semibold text-ink-700 transition hover:border-ink-400 hover:bg-ink-50"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1 rounded-full border border-ink-100 px-4 text-sm font-semibold text-ink-300">
                    Next <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
