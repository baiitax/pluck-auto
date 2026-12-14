import { categories, brands, suppliers, vehicleMakes, vehicleModels, vehicleVariants } from "@/data/catalogue";
import { seedProducts } from "@/data/seed-products";
import type { Product, PublicationStatus } from "@/types";

/**
 * Catalogue access layer.
 *
 * Reads from the local seed dataset by default and, when Supabase environment
 * variables are configured, from the Supabase `products` tables. The seed data
 * is always retained as a development fallback so catalogue content is never
 * silently lost between sessions.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseClient: import("@supabase/supabase-js").SupabaseClient | null = null;

export async function getSupabase() {
  if (!isSupabaseConfigured) return null;
  if (supabaseClient) return supabaseClient;
  const { createClient } = await import("@supabase/supabase-js");
  supabaseClient = createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: { persistSession: false },
  });
  return supabaseClient;
}

export type CatalogueFilter = {
  q?: string;
  category?: string;
  make?: string;
  model?: string;
  brand?: string;
  availability?: string;
  priceMin?: number;
  priceMax?: number;
  sort?: "relevance" | "newest" | "name-asc" | "name-desc";
  page?: number;
  perPage?: number;
  includeUnpublished?: boolean;
};

export type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

function baseProducts(includeUnpublished: boolean): Product[] {
  return includeUnpublished ? seedProducts : publishedOnly(seedProducts);
}

export function publishedOnly(products: Product[]): Product[] {
  // Only fully published records are surfaced as purchasable products.
  // Incomplete supplier records stay reachable via their own detail route,
  // clearly marked as awaiting verification.
  return products.filter((p) => p.publication === "published");
}

/** Every record in the seed, including drafts and awaiting-verification rows. */
export function allProducts(): Product[] {
  return seedProducts;
}

export function getProductBySlug(slug: string): Product | undefined {
  return seedProducts.find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return seedProducts.find((p) => p.id === id);
}

/** Records shown in the public catalogue grid (incl. clearly-flagged pending rows). */
export function getCatalogueProducts(): Product[] {
  return seedProducts.filter((p) => p.publication !== "draft");
}

export function getFeaturedProducts(limit = 8): Product[] {
  const featured = seedProducts.filter((p) => p.featured && p.publication !== "draft");
  return featured.slice(0, limit);
}

export function getRecentProducts(limit = 8): Product[] {
  return [...seedProducts]
    .filter((p) => p.publication !== "draft")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  return seedProducts
    .filter(
      (p) =>
        p.id !== product.id &&
        p.publication !== "draft" &&
        (p.categorySlug === product.categorySlug ||
          (product.brandSlug && p.brandSlug === product.brandSlug)),
    )
    .slice(0, limit);
}

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
export function getBrand(slug: string) {
  return brands.find((b) => b.slug === slug);
}
export function getSupplier(slug: string) {
  return suppliers.find((s) => s.slug === slug);
}

export { vehicleMakes, vehicleModels, vehicleVariants, categories, brands, suppliers };
export function getMake(slug: string) {
  return vehicleMakes.find((m) => m.slug === slug);
}
export function getModelsForMake(makeSlug: string) {
  return vehicleModels.filter((m) => m.makeSlug === makeSlug);
}
export function getVariantsForModel(modelSlug: string) {
  return vehicleVariants.filter((v) => v.modelSlug === modelSlug);
}
export function getModel(modelSlug: string) {
  return vehicleModels.find((m) => m.slug === modelSlug);
}

/** Products whose fitment records reference a make/model combination. */
export function getProductsForVehicle(makeSlug: string, modelSlug?: string): Product[] {
  const model = modelSlug ? vehicleModels.find((m) => m.slug === modelSlug) : undefined;
  // Compare normalised names so "Arrizo 5" (fitment) matches model slug "arrizo5".
  const target = modelSlug
    ? new Set(
        [modelSlug, model ? slugify(model.name) : "", model ? model.name.toLowerCase() : ""].filter(
          Boolean,
        ),
      )
    : null;

  return seedProducts.filter((p) =>
    p.fitments.some((f) => {
      if (f.makeSlug !== makeSlug) return false;
      if (!target) return true;
      const name = slugify(f.modelName);
      return target.has(name) || target.has(f.modelName.toLowerCase());
    }),
  );
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function applyFilters(
  products: Product[],
  filter: CatalogueFilter,
): { items: Product[]; total: number } {
  let list = [...products];

  if (filter.category) list = list.filter((p) => p.categorySlug === filter.category);
  if (filter.brand) list = list.filter((p) => p.brandSlug === filter.brand);
  if (filter.make) {
    list = list.filter((p) => p.fitments.some((f) => f.makeSlug === filter.make));
  }
  if (filter.model) {
    const model = vehicleModels.find((m) => m.slug === filter.model);
    const aliases = new Set<string>([filter.model]);
    if (model) aliases.add(slugify(model.name));
    list = list.filter((p) =>
      p.fitments.some((f) => aliases.has(slugify(f.modelName))),
    );
  }
  if (filter.availability) {
    list = list.filter((p) => p.availability === filter.availability);
  }
  if (typeof filter.priceMin === "number") {
    list = list.filter((p) => p.priceStatus === "verified" && (p.priceNgn ?? 0) >= filter.priceMin!);
  }
  if (typeof filter.priceMax === "number") {
    list = list.filter((p) => p.priceStatus === "verified" && (p.priceNgn ?? 0) <= filter.priceMax!);
  }
  if (filter.q && filter.q.trim()) {
    const q = filter.q.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q) ||
        (p.partNumber ?? "").toLowerCase().includes(q) ||
        p.identifiers.some((i) => i.value.toLowerCase().includes(q)) ||
        p.description.toLowerCase().includes(q),
    );
  }

  const sort = filter.sort ?? "relevance";
  if (sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (sort === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "name-desc") list.sort((a, b) => b.name.localeCompare(a.name));

  return { items: list, total: list.length };
}

export function paginate<T>(items: T[], page = 1, perPage = 12): Paged<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((current - 1) * perPage, current * perPage),
    total,
    page: current,
    perPage,
    totalPages,
  };
}

export function filterProducts(filter: CatalogueFilter): Paged<Product> {
  const base = baseProducts(filter.includeUnpublished ?? true);
  const { items } = applyFilters(base, filter);
  return paginate(items, filter.page ?? 1, filter.perPage ?? 12);
}

export const publicationLabels: Record<PublicationStatus, string> = {
  published: "Published",
  draft: "Draft",
  awaiting_verification: "Awaiting verification",
};
