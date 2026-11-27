import { cacheLife, cacheTag } from "next/cache";
import {
  isResultType,
  MIN_QUERY_LENGTH,
  SEARCH_RESULTS_LIMIT,
  type EntityType,
  type SearchResponse,
  type SearchResult,
} from "./search";

const API_URL = process.env.SEARCH_API_URL ?? "http://localhost:4000";

/**
 * Fail fast instead of holding a Suspense boundary (and the user) hostage when
 * the search service is unreachable. The timeout is deliberately shorter than
 * a typical page request budget.
 */
const REQUEST_TIMEOUT_MS = 5_000;

/** Invalidate with `revalidateTag(SEARCH_RESULTS_TAG)` after catalog changes. */
export const SEARCH_RESULTS_TAG = "search-results";

/**
 * Cached read for one query/type pair.
 *
 * `"use cache"` is applied to the data function, not to a component, so:
 *   - the cache key is exactly `(query, type)`,
 *   - the presentation layer stays a pure, composable Server Component,
 *   - the cached scope can be reused by other routes (e.g. a header preview).
 *
 * Callers must await this inside a Suspense boundary: the arguments come from
 * `searchParams`, which is runtime data.
 */
export async function getSearchResults(
  query: string,
  type?: EntityType,
): Promise<SearchResponse> {
  "use cache";
  // The API keeps a 30s in-memory cache for popular queries; match its
  // freshness window so the client router and the upstream agree.
  cacheLife("seconds");
  cacheTag(SEARCH_RESULTS_TAG);

  // The API rejects shorter queries. Keep this function safe to call from any
  // server component without duplicating the page's UI-level guard.
  if (query.length < MIN_QUERY_LENGTH) {
    return { query, type: type ?? "all", count: 0, results: [] };
  }

  const params = new URLSearchParams({
    q: query,
    limit: String(SEARCH_RESULTS_LIMIT),
  });
  if (type) params.set("type", type);

  const response = await fetch(`${API_URL}/search?${params}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Search API failed with ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }

  return normalizeSearchResponse(await response.json(), query, type);
}

/**
 * The API is a separate deployment, so validate its payload instead of
 * trusting a TypeScript assertion. Malformed hits are dropped; a malformed
 * envelope fails loudly into the results error boundary.
 */
function normalizeSearchResponse(
  payload: unknown,
  query: string,
  type?: EntityType,
): SearchResponse {
  if (!payload || typeof payload !== "object") {
    throw new Error("Search API returned an invalid response body");
  }

  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.results)) {
    throw new Error("Search API response is missing a results array");
  }

  const results = record.results
    .map(toSearchResult)
    .filter((result): result is SearchResult => result !== null);

  return {
    query,
    type: type ?? "all",
    count: typeof record.count === "number" ? record.count : results.length,
    results,
  };
}

function toSearchResult(value: unknown): SearchResult | null {
  if (!value || typeof value !== "object") return null;

  const record = value as Record<string, unknown>;
  const { type, key, title } = record;

  if (
    !isResultType(type) ||
    typeof key !== "string" ||
    typeof title !== "string"
  ) {
    return null;
  }

  return {
    type,
    key,
    title,
    breadcrumb:
      typeof record.breadcrumb === "string" ? record.breadcrumb : null,
    imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : null,
    price: typeof record.price === "number" ? record.price : null,
    score: typeof record.score === "number" ? record.score : 0,
  };
}
