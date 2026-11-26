import { sql } from "drizzle-orm";
import { db } from "@repo/db";

/**
 * Search execution against the `search` schema views (packages/db).
 *
 * Every query runs inside ONE transaction:
 *   - `app.q`                     the raw query string
 *   - `pg_trgm.word_similarity_threshold`  fuzzy cutoff (?threshold=)
 *   - `app.per_type`              per-type quota (unified mode only)
 *
 * Products are TIERED (1M rows — see packages/db search migration):
 *   1. name tier      substring + lexeme on the name   (search.products)
 *   2. description    description-only matches        (search.products_desc)
 *   3. trigram tier   typo rescue via word similarity  (search.products_fuzzy)
 * Each next tier runs only when the previous one came up short, so a
 * broad-but-clean query never pays for fuzzy matching, and a typo
 * never pays for the broad arms.
 */

export const ENTITY_TYPES = [
  "collections",
  "categories",
  "subcollections",
  "subcategories",
  "products",
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export interface SearchParams {
  q: string;
  type?: EntityType;
  limit: number;
  perType: number;
  threshold: number;
}

export interface SearchResult {
  type: string;
  key: string;
  title: string;
  breadcrumb: string | null;
  imageUrl: string | null;
  price: number | null;
  score: number;
}

interface RawRow {
  type: string;
  key: string;
  title: string;
  breadcrumb: string | null;
  image_url: string | null;
  price: string | null;
  score: number | string;
}

const toResult = (r: RawRow): SearchResult => ({
  type: r.type,
  key: r.key,
  title: r.title,
  breadcrumb: r.breadcrumb,
  imageUrl: r.image_url,
  price: r.price === null ? null : Number(r.price),
  score: Number(r.score),
});

/**
 * Popular-query cache: a short-TTL LRU in front of Postgres. Broad,
 * popular terms ("pencil") are exactly the slowest uncached queries
 * and exactly the ones that repeat, so the tail collapses.
 */
const CACHE_TTL_MS = 30_000;
const CACHE_MAX_ENTRIES = 1_000;
const cache = new Map<string, { at: number; value: SearchResult[] }>();

const cacheKey = (p: SearchParams): string =>
  JSON.stringify([p.q.toLowerCase(), p.type ?? null, p.limit, p.perType, p.threshold]);

function cacheGet(key: string): SearchResult[] | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  // refresh LRU position
  cache.delete(key);
  cache.set(key, hit);
  return hit.value;
}

function cacheSet(key: string, value: SearchResult[]): void {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    // evict oldest entry (first key in insertion order)
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

const VIEW_ALLOWLIST = new Set([
  ...ENTITY_TYPES,
  "unified",
  "products_desc",
  "products_fuzzy",
]);

async function queryRows(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  view: string,
  limit: number,
): Promise<RawRow[]> {
  // `view` is validated against VIEW_ALLOWLIST at every call site,
  // so raw interpolation here is safe by construction.
  const qualified = VIEW_ALLOWLIST.has(view) ? `search.${view}` : "";
  if (!qualified) throw new Error(`Unknown search view: ${view}`);
  const res = (await tx.execute(
    sql.raw(`SELECT * FROM ${qualified} LIMIT ${limit}`),
  )) as unknown as { rows: RawRow[] };
  return res.rows;
}

export async function search(params: SearchParams): Promise<SearchResult[]> {
  const key = cacheKey(params);
  const cached = cacheGet(key);
  if (cached) return cached;

  const rows = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.q', ${params.q}, true)`);
    await tx.execute(
      sql`SELECT set_config('pg_trgm.word_similarity_threshold', ${String(params.threshold)}, true)`,
    );

    const wantProducts = params.type === undefined || params.type === "products";

    // ---- round 1 ---------------------------------------------------
    if (params.type === undefined) {
      await tx.execute(sql`SELECT set_config('app.per_type', ${String(params.perType)}, true)`);
    }
    const round1 = await queryRows(
      tx,
      params.type ?? "unified",
      params.type === undefined ? params.limit : params.limit,
    );

    // ---- product fill rounds (only when the name tier is short) ----
    if (!wantProducts) return round1;

    const seen = new Set(round1.map((r) => `${r.type}:${r.key}`));
    const fills: RawRow[] = [];
    const quota = params.type === undefined ? params.perType : params.limit;
    const have = round1.filter((r) => r.type === "product").length;
    let remaining = quota - have;

    if (remaining > 0) {
      const desc = await queryRows(tx, "products_desc", remaining);
      for (const row of desc) {
        if (seen.has(`product:${row.key}`)) continue;
        seen.add(`product:${row.key}`);
        fills.push(row);
        remaining--;
      }
    }

    if (remaining > 0) {
      const fuzzy = (await queryRows(tx, "products_fuzzy", quota)).filter(
        (row) => !seen.has(`product:${row.key}`),
      );
      for (const row of fuzzy) {
        if (remaining <= 0) break;
        seen.add(`product:${row.key}`);
        fills.push(row);
        remaining--;
      }
    }

    // round 1 keeps its global score order; fills (weaker tiers)
    // follow, then everything is ordered by score once more.
    return [...round1, ...fills];
  });

  const merged = rows
    .map(toResult)
    .sort((a, b) => b.score - a.score)
    .slice(0, params.limit);

  cacheSet(key, merged);
  return merged;
}
