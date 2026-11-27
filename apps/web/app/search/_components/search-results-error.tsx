"use client";

import { catchError, type ErrorInfo } from "next/error";
import { useEffect } from "react";
import { SearchEmptyState } from "./search-empty-state";
import styles from "../search.module.css";

interface SearchResultsErrorProps {
  query: string;
}

function SearchResultsErrorFallback(
  { query }: SearchResultsErrorProps,
  { error, retry }: ErrorInfo,
) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <SearchEmptyState
      tone="error"
      title="Search is unavailable"
      description={
        <>
          We couldn&rsquo;t load results for{" "}
          <strong>&ldquo;{query}&rdquo;</strong>. The search service may be
          temporarily down.
        </>
      }
      action={
        <button
          type="button"
          className={styles.emptyButton}
          onClick={() => retry()}
        >
          Try again
        </button>
      }
    />
  );
}

/**
 * Component-level error boundary around the cached results read. Wrapping only
 * the results (instead of using the route-level `error.tsx`) keeps the page
 * title, input, and filters interactive when the API fails.
 */
export const SearchResultsErrorBoundary = catchError(
  SearchResultsErrorFallback,
);
