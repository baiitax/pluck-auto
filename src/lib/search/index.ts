import { getCatalogueProducts } from "@/lib/catalogue";
import type { SearchResult } from "@/types";

/**
 * Search across product names, part numbers, supplier SKUs, manufacturer
 * identifiers, vehicle models and engine codes.
 *
 * Exact part-number matches rank first. Results are never fabricated — when
 * nothing matches, an empty result set is returned.
 */

function normalize(value: string): string {
  return value.toLowerCase().trim();
}

/** Loose comparison tolerant of common transpositions/typos for alphanumeric codes. */
function fuzzyCodeMatch(query: string, candidate: string): boolean {
  const q = normalize(query).replace(/[^a-z0-9]/g, "");
  const c = normalize(candidate).replace(/[^a-z0-9]/g, "");
  if (!q || !c) return false;
  if (c.includes(q)) return true;
  if (q.length < 5) return false;
  // Character-bigram overlap as a light typo tolerance.
  const qBigrams = new Set<string>();
  for (let i = 0; i < q.length - 1; i++) qBigrams.add(q.slice(i, i + 2));
  let hits = 0;
  for (let i = 0; i < c.length - 1; i++) if (qBigrams.has(c.slice(i, i + 2))) hits++;
  return hits / Math.max(1, c.length - 1) >= 0.7;
}

export function searchProducts(query: string, limit = 12): SearchResult[] {
  const q = normalize(query);
  if (!q) return [];
  const products = getCatalogueProducts();
  const results: SearchResult[] = [];

  for (const product of products) {
    let score = 0;
    let matchedOn = "";

    const partNumber = product.partNumber ? normalize(product.partNumber) : "";
    if (partNumber && q === partNumber) {
      score = 100;
      matchedOn = "Exact part number";
    } else if (partNumber && fuzzyCodeMatch(q, partNumber)) {
      score = 80;
      matchedOn = "Part number";
    }

    if (!score) {
      const idMatch = product.identifiers.find(
        (i) => normalize(i.value) === q || fuzzyCodeMatch(q, i.value),
      );
      if (idMatch) {
        score = idMatch.type === "part_number" ? 85 : 60;
        matchedOn = idMatch.type === "part_number" ? "Part number" : "Supplier SKU";
      }
    }

    if (!score && normalize(product.name).includes(q)) {
      score = 55;
      matchedOn = "Product name";
    }

    if (!score && normalize(product.supplierName).includes(q)) {
      score = 50;
      matchedOn = "Supplier product name";
    }

    if (!score) {
      const fit = product.fitments.find(
        (f) =>
          normalize(f.modelName).includes(q) ||
          q.includes(normalize(f.modelName)) ||
          (f.engines ?? []).some((e) => fuzzyCodeMatch(q, e) || normalize(e) === q),
      );
      if (fit) {
        score = 40;
        matchedOn = "Vehicle fitment";
      }
    }

    if (!score && normalize(product.description).includes(q)) {
      score = 20;
      matchedOn = "Description";
    }

    if (score > 0) results.push({ product, score, matchedOn });
  }

  return results
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, limit);
}

export type Suggestion =
  | { type: "product"; label: string; sublabel?: string; href: string }
  | { type: "query"; label: string; href: string };

export function getSuggestions(query: string, limit = 8): Suggestion[] {
  const results = searchProducts(query, limit);
  const seen = new Set<string>();
  const suggestions: Suggestion[] = [];

  for (const r of results) {
    const key = `p:${r.product.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push({
      type: "product",
      label: r.product.name,
      sublabel: r.product.partNumber ?? r.matchedOn,
      href: `/product/${r.product.slug}`,
    });
    if (suggestions.length >= limit) break;
  }

  const q = query.trim();
  if (q && !suggestions.some((s) => s.label.toLowerCase() === q.toLowerCase())) {
    suggestions.push({ type: "query", label: q, href: `/shop?q=${encodeURIComponent(q)}` });
  }
  return suggestions.slice(0, limit);
}

const HISTORY_KEY = "pluck-search-history";
const HISTORY_MAX = 6;

export function getSearchHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function pushSearchHistory(query: string): string[] {
  if (typeof window === "undefined") return [];
  const q = query.trim();
  if (!q) return getSearchHistory();
  const next = [q, ...getSearchHistory().filter((v) => v.toLowerCase() !== q.toLowerCase())].slice(
    0,
    HISTORY_MAX,
  );
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — history is best-effort */
  }
  return next;
}

export function clearSearchHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* ignore */
  }
}
