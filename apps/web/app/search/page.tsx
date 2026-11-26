import type { Metadata } from "next";
import { Suspense } from "react";
import { parseSearchParams } from "../../lib/search";
import { SearchFilters } from "./_components/search-filters";
import { SearchInput } from "./_components/search-input";
import { SearchResults } from "./_components/search-results";
import styles from "./search.module.css";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search collections, categories, subcategories, and products across the catalog.",
};

type SearchParamsPromise = PageProps<"/search">["searchParams"];

export default function SearchPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Search</h1>
        <Suspense
          fallback={<div className={styles.inputSkeleton} aria-hidden="true" />}
        >
          <SearchInput />
        </Suspense>
      </header>

      <Suspense
        fallback={<div className={styles.filtersSkeleton} aria-hidden="true" />}
      >
        <SearchFiltersSection searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<ResultsSkeleton />}>
        <SearchResultsSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// Runtime data (`searchParams`) is read here, at a Suspense boundary, and only
// plain strings are passed into the cached <SearchResults /> component.
async function SearchFiltersSection({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const { query, type } = parseSearchParams(await searchParams);
  return <SearchFilters query={query} activeType={type} />;
}

async function SearchResultsSection({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const { query, type } = parseSearchParams(await searchParams);
  return <SearchResults query={query} type={type} />;
}

function ResultsSkeleton() {
  return (
    <div
      className={styles.resultsSkeleton}
      role="status"
      aria-label="Loading results"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className={styles.skeleton} />
      ))}
    </div>
  );
}
