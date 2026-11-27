import styles from "../search.module.css";

export function SearchFormSkeleton() {
  return <div className={styles.inputSkeleton} aria-hidden="true" />;
}

export function SearchFiltersSkeleton() {
  return <div className={styles.filtersSkeleton} aria-hidden="true" />;
}

export function SearchResultsSkeleton() {
  return (
    <div className={styles.resultsSkeleton}>
      <p role="status" className={styles.srOnly}>
        Loading search results…
      </p>
      <div aria-hidden="true" className={styles.skeletonGroups}>
        {Array.from({ length: 3 }, (_, groupIndex) => (
          <div key={groupIndex} className={styles.skeletonGroup}>
            <div className={styles.skeletonHeading} />
            {Array.from({ length: 2 }, (_, cardIndex) => (
              <div key={cardIndex} className={styles.skeleton} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
