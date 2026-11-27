import {
  ENTITY_TYPES,
  SEARCH_TYPE_LABELS,
  searchHref,
  type EntityType,
} from "../../../lib/search";
import { SearchFilterLink } from "./search-filter-link";
import styles from "../search.module.css";

interface SearchFiltersProps {
  query: string;
  activeType?: EntityType;
}

const FILTERS = [
  { label: "All", value: undefined },
  ...ENTITY_TYPES.map((type) => ({
    label: SEARCH_TYPE_LABELS[type],
    value: type,
  })),
] satisfies readonly { label: string; value?: EntityType }[];

/**
 * Server-rendered filter list. Keeping filters as real links means they work
 * without JavaScript, preserve the query, and let Partial Prefetching warm the
 * shared App Shell before the click.
 */
export function SearchFilters({ query, activeType }: SearchFiltersProps) {
  return (
    <nav className={styles.filters} aria-label="Filter results by type">
      {FILTERS.map(({ label, value }) => (
        <SearchFilterLink
          key={label}
          href={searchHref(query, value)}
          label={label}
          active={value === activeType}
        />
      ))}
    </nav>
  );
}
