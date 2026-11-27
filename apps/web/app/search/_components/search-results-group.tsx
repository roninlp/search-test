import { SearchResultCard } from "@repo/ui/search-result-card";
import type { SearchResultGroup } from "../../../lib/search";
import styles from "../search.module.css";

interface SearchResultsGroupProps {
  group: SearchResultGroup;
}

/**
 * One entity-type section. The group owns the `h2`, so cards render their
 * titles as `h3` and the page keeps a valid heading outline.
 */
export function SearchResultsGroup({ group }: SearchResultsGroupProps) {
  const isProducts = group.type === "product";
  const headingId = `search-group-${group.type}`;

  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <div className={styles.groupHeader}>
        <h2 id={headingId} className={styles.groupTitle}>
          {group.label}
        </h2>
        <span className={styles.groupCount}>{group.results.length}</span>
      </div>

      <ul className={isProducts ? styles.productList : styles.taxonomyList}>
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
}
