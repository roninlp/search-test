import type { EntityType } from "../../../lib/search";
import { getSearchResults } from "../../../lib/search-data";
import { SearchResults } from "./search-results";
import { SearchNoResults } from "./search-results-states";

interface SearchResultsQueryProps {
  query: string;
  type?: EntityType;
}

/**
 * Async data controller for a valid query. It only decides between "no
 * matches" and the presentation; loading and failure are handled by the
 * surrounding Suspense and error boundaries.
 */
export async function SearchResultsQuery({
  query,
  type,
}: SearchResultsQueryProps) {
  const data = await getSearchResults(query, type);

  if (data.results.length === 0) {
    return <SearchNoResults query={query} type={type} />;
  }

  return <SearchResults query={query} results={data.results} />;
}
