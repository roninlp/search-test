import Link from "next/link";
import { SearchFilterPending } from "./search-filter-pending";
import styles from "../search.module.css";

interface SearchFilterLinkProps {
  href: string;
  label: string;
  active: boolean;
}

/**
 * One filter pill. `SearchFilters` owns the list/order; this component owns the
 * link semantics and pending feedback.
 */
export function SearchFilterLink({
  href,
  label,
  active,
}: SearchFilterLinkProps) {
  return (
    <Link
      href={href}
      className={
        active ? `${styles.filter} ${styles.filterActive}` : styles.filter
      }
      aria-current={active ? "page" : undefined}
    >
      {label}
      <SearchFilterPending />
    </Link>
  );
}
