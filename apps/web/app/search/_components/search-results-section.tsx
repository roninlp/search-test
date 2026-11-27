import { MIN_QUERY_LENGTH, parseSearchParams } from "../../../lib/search";
import { SearchResultsErrorBoundary } from "./search-results-error";
import { SearchResultsQuery } from "./search-results-query";
import { SearchShortQueryState } from "./search-results-states";
import type { SearchParamsPromise } from "./search-types";

interface SearchResultsSectionProps {
  searchParams: SearchParamsPromise;
}

/**
 * Reads runtime `searchParams` inside the page's Suspense boundary and routes
 * to one of three composed states:
 *
 *   - too short  → `SearchShortQueryState` (no network)
 *   - success    → `SearchResultsQuery` → `SearchResults` / `SearchNoResults`
 *   - failure    → `SearchResultsErrorBoundary`
 */
export async function SearchResultsSection({
  searchParams,
}: SearchResultsSectionProps) {
  const { query, type } = parseSearchParams(await searchParams);

  if (query.length < MIN_QUERY_LENGTH) {
    return <SearchShortQueryState query={query} />;
  }

  return (
    <SearchResultsErrorBoundary query={query}>
      <SearchResultsQuery query={query} type={type} />
    </SearchResultsErrorBoundary>
  );
}
