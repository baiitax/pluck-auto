import { getCatalogueProducts, isSupabaseConfigured, getSupabase } from "@/lib/catalogue";
import type { Product } from "@/types";

/**
 * Repository that prefers Supabase rows when credentials are configured and
 * always falls back to the bundled seed catalogue so the storefront keeps
 * working in local development without production credentials.
 */

type DbProductRow = {
  id: string;
  slug: string;
  name: string;
  supplier_name: string;
  part_number: string | null;
  brand_slug: string | null;
  category_slug: string;
  description: string;
  specs: { label: string; value: string }[] | null;
  price_ngn: number | null;
  price_status: string;
  availability: string;
  fulfilment_estimate: string | null;
  quality_classification: string | null;
  warranty: string | null;
  fitments: Product["fitments"] | null;
  identifiers: Product["identifiers"] | null;
  media: Product["media"] | null;
  publication_status: string;
  verification_note: string | null;
  supplier_slug: string;
  created_at: string;
  featured: boolean | null;
};

function mapRow(row: DbProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    supplierName: row.supplier_name,
    partNumber: row.part_number ?? undefined,
    brandSlug: row.brand_slug ?? undefined,
    categorySlug: row.category_slug,
    description: row.description,
    specs: row.specs ?? [],
    priceNgn: row.price_ngn,
    priceStatus: row.price_status as Product["priceStatus"],
    availability: row.availability as Product["availability"],
    fulfilmentEstimate: row.fulfilment_estimate ?? undefined,
    qualityClassification: row.quality_classification ?? undefined,
    warranty: row.warranty ?? undefined,
    fitments: row.fitments ?? [],
    identifiers: row.identifiers ?? [],
    media: row.media ?? [],
    publication: row.publication_status as Product["publication"],
    verificationNote: row.verification_note ?? undefined,
    supplierSlug: row.supplier_slug,
    createdAt: row.created_at,
    featured: row.featured ?? false,
  };
}

export async function fetchCatalogueProducts(): Promise<{ products: Product[]; source: "supabase" | "seed" }> {
  if (!isSupabaseConfigured) {
    return { products: getCatalogueProducts(), source: "seed" };
  }
  try {
    const supabase = await getSupabase();
    if (!supabase) return { products: getCatalogueProducts(), source: "seed" };
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data || data.length === 0) {
      return { products: getCatalogueProducts(), source: "seed" };
    }
    return { products: data.map(mapRow), source: "supabase" };
  } catch {
    return { products: getCatalogueProducts(), source: "seed" };
  }
}
