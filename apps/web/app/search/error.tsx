"use client";

import { useEffect } from "react";
import styles from "./search.module.css";

export default function SearchError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className={styles.error} role="alert">
      <h2>Search is unavailable</h2>
      <p>
        We couldn&rsquo;t reach the search service. Make sure the API is
        running, then try again.
      </p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
