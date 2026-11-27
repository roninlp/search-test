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

export type SearchResultHeadingLevel = 2 | 3 | 4;

export interface SearchResultCardProps {
  result: SearchResultItem;
  /** Human-readable entity type (e.g. "Products"). Falls back to the raw type. */
  typeLabel?: string;
  className?: string;
  /**
   * Heading level for the card title. Cards are rendered inside a result-group
   * section, so the default keeps the document outline valid (`h3` below the
   * group's `h2`).
   */
  headingLevel?: SearchResultHeadingLevel;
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
  headingLevel = 3,
}: SearchResultCardProps): JSX.Element {
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const fallbackInitial = result.title.trim().charAt(0).toUpperCase() || "?";

  return (
    <article className={className} data-type={result.type}>
      <div data-slot="media" aria-hidden="true">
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
          <span>{fallbackInitial}</span>
        )}
      </div>
      <div data-slot="body">
        <p data-slot="eyebrow">{typeLabel ?? result.type}</p>
        <Heading data-slot="title">{result.title}</Heading>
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
