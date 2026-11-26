/**
 * Search API client and shared types for the web app.
 *
 * The API (apps/api) exposes `GET /search` with:
 *   q          free-text query (3-200 chars)
 *   type       optional entity type; omit for the unified ranked list
 *   limit      max results (1-50, default 20)
 *   per_type   per-type quota in unified mode (1-20, default 5)
 *   threshold  pg_trgm fuzzy cutoff (0.05-1, default 0.4)
 */

export const ENTITY_TYPES = [
  "collections",
  "categories",
  "subcollections",
  "subcategories",
  "products",
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export const SEARCH_TYPE_LABELS: Record<EntityType, string> = {
  collections: "Collections",
  categories: "Categories",
  subcollections: "Subcollections",
  subcategories: "Subcategories",
  products: "Products",
};

/** Display order for grouped search results, top to bottom. */
export const RESULT_TYPE_GROUPS = [
  { type: "category", label: "Categories" },
  { type: "subcategory", label: "Subcategories" },
  { type: "collection", label: "Collections" },
  { type: "subcollection", label: "Subcollections" },
  { type: "product", label: "Products" },
] as const;

export interface SearchResultGroup {
  type: string;
  label: string;
  results: SearchResult[];
}

export const MIN_QUERY_LENGTH = 3;
export const MAX_QUERY_LENGTH = 200;

export interface SearchResult {
  type: string;
  key: string;
  title: string;
  breadcrumb: string | null;
  imageUrl: string | null;
  price: number | null;
  score: number;
}

export interface SearchResponse {
  query: string;
  type: EntityType | "all";
  count: number;
  results: SearchResult[];
}

export interface SearchOptions {
  q: string;
  type?: EntityType;
  limit?: number;
}

const API_URL = process.env.SEARCH_API_URL ?? "http://localhost:4000";

export function isEntityType(value: unknown): value is EntityType {
  return (
    typeof value === "string" &&
    (ENTITY_TYPES as readonly string[]).includes(value)
  );
}

/** Group hits by entity type while preserving the display order. */
export function groupSearchResults(
  results: SearchResult[],
): SearchResultGroup[] {
  return RESULT_TYPE_GROUPS.map((group) => ({
    type: group.type,
    label: group.label,
    results: results.filter((result) => result.type === group.type),
  })).filter((group) => group.results.length > 0);
}

/** Extract and validate the search page's URL params. */
export function parseSearchParams(params: {
  q?: string | string[];
  type?: string | string[];
}): { query: string; type?: EntityType } {
  const query =
    typeof params.q === "string"
      ? params.q.trim().slice(0, MAX_QUERY_LENGTH)
      : "";
  const type = isEntityType(params.type) ? params.type : undefined;
  return { query, type };
}

/** Build a `/search` URL that keeps the current query when filtering. */
export function searchHref(query: string, type?: EntityType): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (type) params.set("type", type);
  const search = params.toString();
  return search ? `/search?${search}` : "/search";
}

/** Uncached fetch; call it from a cached scope (e.g. a `use cache` component). */
export async function fetchSearchResults({
  q,
  type,
  limit = 20,
}: SearchOptions): Promise<SearchResponse> {
  const params = new URLSearchParams({ q, limit: String(limit) });
  if (type) params.set("type", type);

  const response = await fetch(`${API_URL}/search?${params}`, {
    headers: { accept: "application/json" },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Search API failed with ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }

  return (await response.json()) as SearchResponse;
}
