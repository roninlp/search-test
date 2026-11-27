import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchFiltersSection } from "./_components/search-filters-section";
import { SearchForm } from "./_components/search-form";
import { SearchResultsSection } from "./_components/search-results-section";
import {
  SearchFiltersSkeleton,
  SearchFormSkeleton,
  SearchResultsSkeleton,
} from "./_components/search-skeletons";
import type { SearchParamsPromise } from "./_components/search-types";
import styles from "./search.module.css";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search collections, categories, subcategories, and products across the catalog.",
  // Query permutations are low-value crawl targets; keep the result pages out
  // of indexes while still letting crawlers follow links from them.
  robots: { index: false, follow: true },
};

/**
 * Static shell and composition root for the search route.
 *
 * No runtime data is read here, so Partial Prefetching can ship this shell
 * immediately. Each section reads `searchParams` (or calls `useSearchParams`)
 * inside its own Suspense boundary, keeping URL-dependent work out of the
 * prerendered shell.
 */
export default function SearchPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Search</h1>
        <Suspense fallback={<SearchFormSkeleton />}>
          <SearchForm />
        </Suspense>
      </header>

      <Suspense fallback={<SearchFiltersSkeleton />}>
        <SearchFiltersSection searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<SearchResultsSkeleton />}>
        <SearchResultsSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
