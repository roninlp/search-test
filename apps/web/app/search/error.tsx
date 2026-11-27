"use client";

import { useEffect } from "react";
import styles from "./search.module.css";

/**
 * Route-level fallback for errors outside the results subtree (for example a
 * failure while reading params). API failures are caught closer to the data by
 * `SearchResultsErrorBoundary`, so the page stays usable in that case.
 */
export default function SearchError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;

  return (
    <main className={styles.page}>
      <div className={styles.error} role="alert">
        <h1>Search is unavailable</h1>
        <p>We couldn&rsquo;t load the search page. Please try again.</p>
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
        {digest ? (
          <p className={styles.errorDigest}>
            Reference: <code>{digest}</code>
          </p>
        ) : null}
      </div>
    </main>
  );
}
