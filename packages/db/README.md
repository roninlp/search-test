# @repo/db

Database package for the ecommerce search playground, wired to the
**NextFaster** dataset ([github.com/ethanniser/NextFaster](https://github.com/ethanniser/NextFaster)):
1,000,000+ AI-generated products in a nested catalog, loaded into a local
Postgres database.

## Local database

A dedicated `nextfaster` database on the local Postgres instance:

```
DATABASE_URL=postgresql://postgres:mypassword@drizzle-postgres.kiri.localhost/nextfaster
```

This is the built-in default in `src/index.ts` and `drizzle.config.ts`.
Override it by setting `DATABASE_URL` (see `.env.example`; `packages/db/.env`
is git-ignored).

Current contents (restored from the repo's ~300 MB `data.sql`, which lives at
`~/Downloads/data.sql`):

| table | rows |
| --- | --- |
| products | 1,008,768 |
| subcategories | 42,236 |
| subcollections | 5,527 |
| categories | 549 |
| collections | 19 |
| users | 0 |

## Usage

From the repo root (or inside `packages/db` without the `pnpm --filter` part):

| Command | What it does |
| --- | --- |
| `pnpm db:import` | Re-imports the dump from `~/Downloads/data.sql` into `nextfaster` (via the `drizzle-postgres` container) |
| `pnpm db:baseline` | Records the baseline migration as applied on a dump-restored database (no-op if already recorded) |
| `pnpm db:generate` | Writes a migration file after schema edits |
| `pnpm db:migrate` | Applies migrations from `drizzle/` (the search schema and everything after the baseline) |
| `pnpm db:push` | One-off direct schema sync (legacy; prefer `db:migrate`) |
| `pnpm db:studio` | Opens Drizzle Studio |

### Migration flow on a dump-restored database

The dump (`db:import`) creates the six base tables itself, so the
baseline migration (`drizzle/20261126152005_baseline`) must be
*recorded as applied* rather than run. Once per fresh restore:

```
pnpm db:import      # creates the base tables + pg_trgm
pnpm db:baseline    # record the baseline as applied
pnpm db:migrate     # applies the search migration (and anything newer)
```

On a truly empty database (no dump), skip `db:import`/`db:baseline`
and run `pnpm db:migrate` directly — the baseline creates the tables
and the search migration follows.

## Search schema (`search.*`)

The `search` Postgres schema (created by
`drizzle/20261126152011_search_schema`) is a self-contained search
layer over the catalog — no base table carries any search-only state.

- **Core views** (`search.core_*`) hold the match predicates and the
  blended score `0.6 * word_similarity + 0.4 * lexeme signal`:
  - substring: `ILIKE '%q%'` (trigram GIN)
  - lexeme: `to_tsvector('english', name) @@ websearch_to_tsquery(...)`
  - fuzzy: `q <<% name` (pg_trgm word similarity, GIN)
- **Enriched views** (`search.collections` … `search.products_*`,
  `search.unified`) join the taxonomy for breadcrumbs, prices and
  images; the joins sit *above* the score sort, so ranked top-N
  queries only join the surviving rows.
- **Parameters** arrive as session GUCs (the API sets them inside one
  transaction): `app.q` (query), `app.per_type` (unified quota), and
  `pg_trgm.word_similarity_threshold` (fuzzy cutoff).
- **Products are tiered** to bound per-query work over 1M rows:
  the API runs the *name* tier (`search.products`), then the
  *description* tier (`search.products_desc`, description-only
  matches at a flat 0.35), then the *trigram* tier
  (`search.products_fuzzy`) — each only when the previous tier came
  up short.

### Local Postgres tuning

The default `shared_buffers=128MB` cannot hold the products heap
(~320 MB) plus its search indexes; broad terms then pay random I/O on
every query. With host RAM to spare, this turns 150-250 ms broad
queries into 5-40 ms:

```sql
ALTER SYSTEM SET shared_buffers = '2GB';
ALTER SYSTEM SET effective_cache_size = '16GB';
ALTER SYSTEM SET max_parallel_workers_per_gather = 4;
-- then restart the container
```

## Relations (`src/relations.ts`)

Relations use the drizzle v1 `defineRelations` syntax and are pre-wired into
the exported `db`, so the relational query builder works out of the box:

```ts
import { db } from "@repo/db";

// One product with its subcategory:
await db.query.products.findFirst({
  where: (p, { eq }) => eq(p.slug, "some-slug"),
  with: { subcategory: true },
});

// The whole tree, four levels deep:
await db.query.collections.findMany({
  with: {
    categories: { with: { subcollections: { with: { subcategories: { with: { products: true } } } } } },
  },
});
```

Plain-table access is also exported (`import { schema } from "@repo/db"`).
