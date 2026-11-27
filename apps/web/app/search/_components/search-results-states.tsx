import Link from "next/link";
import {
  MIN_QUERY_LENGTH,
  SEARCH_TYPE_LABELS,
  searchHref,
  type EntityType,
} from "../../../lib/search";
import { SearchEmptyState } from "./search-empty-state";
import styles from "../search.module.css";

interface SearchShortQueryStateProps {
  query: string;
}

/** Guidance shown before a query is long enough to call the API. */
export function SearchShortQueryState({ query }: SearchShortQueryStateProps) {
  return (
    <SearchEmptyState
      title={query ? "Keep typing" : "Search the catalog"}
      description={
        query
          ? `Enter at least ${MIN_QUERY_LENGTH} characters to see results.`
          : "Find collections, categories, and products across the catalog."
      }
    />
  );
}

interface SearchNoResultsProps {
  query: string;
  type?: EntityType;
}

/** No-match state, with an action that removes an over-narrow filter. */
export function SearchNoResults({ query, type }: SearchNoResultsProps) {
  return (
    <SearchEmptyState
      title={`No results for “${query}”`}
      description={
        type
          ? `Nothing in ${SEARCH_TYPE_LABELS[type]} matched. Try a different term or search across all types.`
          : "Try a different term or check your spelling."
      }
      action={
        <Link
          className={styles.emptyButton}
          href={type ? searchHref(query) : "/search"}
        >
          {type ? "Search all types" : "Clear search"}
        </Link>
      }
    />
  );
}
