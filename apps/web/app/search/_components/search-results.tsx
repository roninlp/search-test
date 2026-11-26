import { cacheLife, cacheTag } from "next/cache";
import { SearchResultCard } from "@repo/ui/search-result-card";
import {
  fetchSearchResults,
  groupSearchResults,
  MIN_QUERY_LENGTH,
  type EntityType,
} from "../../../lib/search";
import styles from "../search.module.css";

interface SearchResultsProps {
  query: string;
  type?: EntityType;
}

/**
 * Cached server component. `query` and `type` are extracted from
 * `searchParams` by the uncached parent, so they become the cache key
 * (see Next.js "passing runtime values to cached functions").
 */
export async function SearchResults({ query, type }: SearchResultsProps) {
  "use cache";
  // The API has a 30s in-memory cache, so a short lifetime matches it.
  cacheLife("seconds");
  // Lets a future mutation invalidate every search result at once.
  cacheTag("search-results");

  if (query.length < MIN_QUERY_LENGTH) {
    return (
      <p className={styles.empty}>
        Type at least {MIN_QUERY_LENGTH} characters to search the catalog.
      </p>
    );
  }

  const data = await fetchSearchResults({ q: query, type, limit: 25 });

  if (data.results.length === 0) {
    return (
      <p className={styles.empty}>
        No results for &ldquo;{query}&rdquo;. Try a different term or filter.
      </p>
    );
  }

  const groups = groupSearchResults(data.results);

  return (
    <section aria-label="Search results" aria-live="polite">
      <p className={styles.resultCount}>
        {data.count} {data.count === 1 ? "result" : "results"} for &ldquo;
        {data.query}&rdquo;
      </p>
      <div className={styles.resultGroups}>
        {groups.map((group) => {
          const isProducts = group.type === "product";
          return (
            <section
              key={group.type}
              className={styles.group}
              aria-labelledby={`search-group-${group.type}`}
            >
              <div className={styles.groupHeader}>
                <h2
                  id={`search-group-${group.type}`}
                  className={styles.groupTitle}
                >
                  {group.label}
                </h2>
                <span className={styles.groupCount}>
                  {group.results.length}
                </span>
              </div>
              <ul
                className={
                  isProducts ? styles.productList : styles.taxonomyList
                }
              >
                {group.results.map((result) => (
                  <li key={`${result.type}:${result.key}`}>
                    <SearchResultCard
                      result={result}
                      className={
                        isProducts
                          ? styles.resultCard
                          : `${styles.resultCard} ${styles.taxonomyCard}`
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
