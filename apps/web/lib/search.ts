/**
 * Shared, client-safe search domain types and URL helpers.
 *
 * This module must stay free of server-only imports (`next/cache`, the API
 * client, `process.env` secrets) because both Server and Client Components
 * import it. Data access lives in `./search-data.ts`.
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

const ENTITY_TYPE_SET: ReadonlySet<string> = new Set(ENTITY_TYPES);

export const SEARCH_TYPE_LABELS: Record<EntityType, string> = {
  collections: "Collections",
  categories: "Categories",
  subcollections: "Subcollections",
  subcategories: "Subcategories",
  products: "Products",
};

/** Entity types returned by the API, in the order they are displayed. */
export const RESULT_TYPE_GROUPS = [
  { type: "category", label: "Categories" },
  { type: "subcategory", label: "Subcategories" },
  { type: "collection", label: "Collections" },
  { type: "subcollection", label: "Subcollections" },
  { type: "product", label: "Products" },
] as const satisfies readonly { type: string; label: string }[];

export type ResultType = (typeof RESULT_TYPE_GROUPS)[number]["type"];

export interface SearchResultGroup {
  type: ResultType;
  label: string;
  results: SearchResult[];
}

export const MIN_QUERY_LENGTH = 3;
export const MAX_QUERY_LENGTH = 200;

/** One page of hits; the API caps `limit` at 50. */
export const SEARCH_RESULTS_LIMIT = 25;

export interface SearchResult {
  type: ResultType;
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

export function isEntityType(value: unknown): value is EntityType {
  return typeof value === "string" && ENTITY_TYPE_SET.has(value);
}

const RESULT_TYPE_SET: ReadonlySet<string> = new Set(
  RESULT_TYPE_GROUPS.map((group) => group.type),
);

export function isResultType(value: unknown): value is ResultType {
  return typeof value === "string" && RESULT_TYPE_SET.has(value);
}

/** Group hits by entity type while preserving the display order. */
export function groupSearchResults(
  results: readonly SearchResult[],
): SearchResultGroup[] {
  const byType = new Map<ResultType, SearchResult[]>();

  for (const result of results) {
    const bucket = byType.get(result.type);
    if (bucket) {
      bucket.push(result);
    } else {
      byType.set(result.type, [result]);
    }
  }

  const groups: SearchResultGroup[] = [];
  for (const { type, label } of RESULT_TYPE_GROUPS) {
    const groupResults = byType.get(type);
    if (groupResults?.length) {
      groups.push({ type, label, results: groupResults });
    }
  }

  return groups;
}

type SearchParamValue = string | string[] | undefined;

function firstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Extract and validate the search page's URL params. */
export function parseSearchParams(params: {
  q?: SearchParamValue;
  type?: SearchParamValue;
}): { query: string; type?: EntityType } {
  const rawQuery = firstValue(params.q) ?? "";
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
  const rawType = firstValue(params.type);
  const type = isEntityType(rawType) ? rawType : undefined;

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
