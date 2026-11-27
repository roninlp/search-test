import { parseSearchParams } from "../../../lib/search";
import { SearchFilters } from "./search-filters";
import type { SearchParamsPromise } from "./search-types";

interface SearchFiltersSectionProps {
  searchParams: SearchParamsPromise;
}

/**
 * Runtime `searchParams` reader for the filters. Kept as its own Suspense
 * section so URL data never enters the static page shell.
 */
export async function SearchFiltersSection({
  searchParams,
}: SearchFiltersSectionProps) {
  const { query, type } = parseSearchParams(await searchParams);
  return <SearchFilters query={query} activeType={type} />;
}
