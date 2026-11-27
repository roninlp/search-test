import { groupSearchResults, type SearchResult } from "../../../lib/search";
import { SearchResultsGroup } from "./search-results-group";
import styles from "../search.module.css";

interface SearchResultsProps {
  query: string;
  results: SearchResult[];
}

const countFormatter = new Intl.NumberFormat("en-US");

/**
 * Pure presentation for a non-empty result set. Fetching, empty states, and
 * error handling live in the loader/section so this component stays trivial to
 * reuse (and to render in tests with fixture data).
 */
export function SearchResults({ query, results }: SearchResultsProps) {
  const groups = groupSearchResults(results);

  return (
    <section aria-label="Search results">
      <p className={styles.resultCount} role="status">
        Showing {countFormatter.format(results.length)}{" "}
        {results.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;
      </p>

      <div className={styles.resultGroups}>
        {groups.map((group) => (
          <SearchResultsGroup key={group.type} group={group} />
        ))}
      </div>
    </section>
  );
}
