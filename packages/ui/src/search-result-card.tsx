import { type JSX } from "react";

/** Shape of a single hit returned by the search API (`GET /search`). */
export interface SearchResultItem {
  type: string;
  key: string;
  title: string;
  breadcrumb: string | null;
  imageUrl: string | null;
  price: number | null;
  score: number;
}

export interface SearchResultCardProps {
  result: SearchResultItem;
  /** Human-readable entity type (e.g. "Products"). Falls back to the raw type. */
  typeLabel?: string;
  className?: string;
}

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/**
 * Presentational card for a search hit. Framework-agnostic so it can render
 * from any server component consumer (and stays usable in `@repo/ui`).
 */
export function SearchResultCard({
  result,
  typeLabel,
  className,
}: SearchResultCardProps): JSX.Element {
  return (
    <article className={className} data-type={result.type}>
      <div data-slot="media" aria-hidden={result.imageUrl ? undefined : true}>
        {result.imageUrl ? (
          <img
            src={result.imageUrl}
            alt=""
            width={72}
            height={72}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span>{result.title.charAt(0).toUpperCase()}</span>
        )}
      </div>
      <div data-slot="body">
        <p data-slot="eyebrow">{typeLabel ?? result.type}</p>
        <h2 data-slot="title">{result.title}</h2>
        {result.breadcrumb ? (
          <p data-slot="breadcrumb">{result.breadcrumb}</p>
        ) : null}
        {result.price !== null ? (
          <p data-slot="price">{priceFormatter.format(result.price)}</p>
        ) : null}
      </div>
    </article>
  );
}
