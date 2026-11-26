import Link from "next/link";
import {
  ENTITY_TYPES,
  SEARCH_TYPE_LABELS,
  searchHref,
  type EntityType,
} from "../../../lib/search";
import styles from "../search.module.css";

interface SearchFiltersProps {
  query: string;
  activeType?: EntityType;
}

const FILTERS: { label: string; value?: EntityType }[] = [
  { label: "All" },
  ...ENTITY_TYPES.map((type) => ({
    label: SEARCH_TYPE_LABELS[type],
    value: type,
  })),
];

/**
 * Server-rendered filter links. Keeping filters as real links means they work
 * without JavaScript and let the router prefetch only the static shell.
 */
export function SearchFilters({ query, activeType }: SearchFiltersProps) {
  return (
    <nav className={styles.filters} aria-label="Filter results by type">
      {FILTERS.map(({ label, value }) => {
        const active = value === activeType;
        return (
          <Link
            key={label}
            href={searchHref(query, value)}
            className={`${styles.filter}${active ? ` ${styles.filterActive}` : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
