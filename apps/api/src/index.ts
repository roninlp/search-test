import { Elysia, t } from "elysia";
import { db } from "@repo/db";
import { sql } from "drizzle-orm";
import { ENTITY_TYPES, search } from "./search";

const PORT = Number(process.env.PORT ?? 4000);

const app = new Elysia()
  .get(
    "/search",
    async ({ query }) => {
      const results = await search({
        q: query.q,
        type: query.type,
        limit: query.limit ?? 20,
        perType: query.per_type ?? 5,
        threshold: query.threshold ?? 0.4,
      });
      return {
        query: query.q,
        type: query.type ?? "all",
        count: results.length,
        results,
      };
    },
    {
      query: t.Object({
        /** Free-text query. Typeahead-friendly: fuzzy via pg_trgm,
         *  substring and lexeme via GIN indexes. */
        q: t.String({ minLength: 3, maxLength: 200 }),
        /** Restrict results to one entity type. Omit for the ranked
         *  cross-entity list with per-type quotas. */
        type: t.Optional(t.Union(ENTITY_TYPES.map((v) => t.Literal(v)))),
        /** Max results (default 20, hard cap 50). */
        limit: t.Optional(t.Numeric({ default: 20, minimum: 1, maximum: 50 })),
        /** Per-type quota in unified mode (default 5, max 20). */
        per_type: t.Optional(t.Numeric({ default: 5, minimum: 1, maximum: 20 })),
        /** pg_trgm word-similarity cutoff for the fuzzy tier
         *  (default 0.4). Lower = fuzzier, higher = stricter. */
        threshold: t.Optional(
          t.Numeric({ default: 0.4, minimum: 0.05, maximum: 1 }),
        ),
      }),
    },
  )
  .get("/health", async () => {
    await db.execute(sql`SELECT 1`);
    return { ok: true };
  });

app.listen(PORT);

console.log(`search api listening on http://localhost:${PORT}`);
