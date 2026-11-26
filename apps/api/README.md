# api

Elysia (Bun) search service over the NextFaster catalog. Serves the
`search` schema views created by `@repo/db`'s migrations — see
[packages/db/README.md](../../packages/db/README.md) for the database
side (indexes, views, tiering, local Postgres tuning).

## Endpoints

### `GET /search`

| param | default | notes |
| --- | --- | --- |
| `q` | — | required, 3–200 chars; free text, typo-tolerant |
| `type` | all | `collections` \| `categories` \| `subcollections` \| `subcategories` \| `products` |
| `limit` | 20 | max results, hard cap 50 |
| `per_type` | 5 | per-type quota in unified mode (1–20) |
| `threshold` | 0.4 | pg_trgm word-similarity cutoff for fuzzy matches (0.05–1) |

Unified mode returns a ranked cross-entity list: every entity type
contributes up to `per_type` results, rank-merged by score. With
`?type=products` the quota is lifted and you get the plain top-N for
that entity.

Products are tiered internally (name match > description-only match >
fuzzy name match); weaker tiers only run when stronger ones come up
short, and a 30 s popular-query LRU cache absorbs repeated broad
terms. Measured cold over the 1M-row catalog: specific terms 5–25 ms,
broad popular terms 40–65 ms, typo queries ~35 ms; cached hits ~0 ms.

```bash
curl "http://localhost:4000/search?q=graphtie+pencil"
curl "http://localhost:4000/search?q=pencil&type=products&limit=10"
curl "http://localhost:4000/search?q=brush&threshold=0.5"
```

Response shape:

```json
{
  "query": "graphtie pencil",
  "type": "all",
  "count": 16,
  "results": [
    {
      "type": "product",
      "key": "soft-lead-02",
      "title": "Jumbo Soft Graphite Pencil 4B",
      "breadcrumb": "Drawing and Sketching / Graphite Pencils / Jumbo Graphite Pencils / Soft Lead",
      "imageUrl": null,
      "price": 3.49,
      "score": 0.6
    }
  ]
}
```

### `GET /health`

Liveness + database roundtrip (`SELECT 1`).

## Running

```bash
pnpm --filter api dev     # bun --hot, port 4000 (PORT to override)
pnpm --filter api build   # bun build -> dist/index.js
```

`DATABASE_URL` defaults to the local dev database baked into
`@repo/db`; set it for any other environment.

## Docker

```bash
docker build -t search-api -f apps/api/Dockerfile .
docker run -p 4000:4000 -e DATABASE_URL=postgres://... search-api
```

## Consuming from the web app (internal, server-side)

```ts
const res = await fetch(
  `http://localhost:4000/search?q=${encodeURIComponent(q)}&limit=8`,
);
const { results } = await res.json();
```

No CORS is configured: this service is internal-only, called from
`apps/web`'s server layer, matching the deployment posture agreed
for v1.
