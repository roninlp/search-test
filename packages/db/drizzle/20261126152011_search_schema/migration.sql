-- Search layer for the NextFaster catalog: a dedicated `search`
-- schema with parameterized views (session GUCs `app.q` /
-- `app.per_type`, set per request by the API service), pg_trgm fuzzy
-- matching and tsvector lexeme matching over the full taxonomy.
--
-- Match strategy (per entity, taxonomy tables use every arm):
--   * substring:  ILIKE '%q%'          (trigram GIN)
--   * lexeme:     tsv @@ tsquery       (tsvector GIN)
--   * fuzzy:      q <<% name            (trigram GIN, word similarity)
-- products (1M rows) is tiered to bound per-query work:
--   name tier -> description tier -> trigram tier; the API runs each
--   next tier only when the previous one came up short.
--
-- Blended score: 0.6 * word_similarity + 0.4 * lexeme signal
-- (clamped ts_rank on small taxonomy tables, substring indicator on
-- products — per-row to_tsvector of long text is too expensive at
-- candidate-set scale).

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE SCHEMA search;

------------------------------------------------------------------
-- Indexes: trigram (fuzzy + ILIKE) and tsvector (lexeme) on every
-- searchable text column. products.name already carries both from
-- the base schema; everything below is new.
------------------------------------------------------------------

CREATE INDEX collections_name_trgm_idx      ON public.collections    USING gin (name gin_trgm_ops);
CREATE INDEX categories_name_trgm_idx      ON public.categories     USING gin (name gin_trgm_ops);
CREATE INDEX subcollections_name_trgm_idx   ON public.subcollections USING gin (name gin_trgm_ops);
CREATE INDEX subcategories_name_trgm_idx    ON public.subcategories  USING gin (name gin_trgm_ops);
CREATE INDEX products_description_trgm_idx  ON public.products       USING gin (description gin_trgm_ops);

CREATE INDEX collections_name_tsvec_idx      ON public.collections    USING gin (to_tsvector('english', name));
CREATE INDEX categories_name_tsvec_idx      ON public.categories     USING gin (to_tsvector('english', name));
CREATE INDEX subcollections_name_tsvec_idx  ON public.subcollections USING gin (to_tsvector('english', name));
CREATE INDEX subcategories_name_tsvec_idx   ON public.subcategories   USING gin (to_tsvector('english', name));
CREATE INDEX products_description_tsvec_idx ON public.products       USING gin (to_tsvector('english', description));

------------------------------------------------------------------
-- Query context, passed via session GUCs by the API (one transaction):
--   app.q        the raw query string
--   app.per_type per-type quota for the unified view (default 5)
-- pg_trgm.word_similarity_threshold is set via SET LOCAL (default 0.4).
-- NULL / empty app.q means "no results".
--
-- The CTE must stay inlinable (not MATERIALIZED): a materialized CTE
-- is parallel-restricted and disables the parallel bitmap scans the
-- products tier depends on.
------------------------------------------------------------------

------------------------------------------------------------------
-- CORE VIEWS (match + score, no enrichment joins)
--
-- Taxonomy tables (19..42k rows) are cheap: every match arm lives in
-- one view per entity, full blended score
--   0.6 * word_similarity + 0.4 * clamped ts_rank.
--
-- products (1M rows) is TIERED to bound work per query:
--   search.core_products       name tier: substring + lexeme on name,
--                              full score, GIN-indexed arms
--   search.core_products_desc  description tier: description-only
--                              matches (deduped against the name
--                              tier), flat score, runs only when the
--                              name tier is short
--   search.core_products_fuzzy trigram tier: word-similarity on name
--                              (typo rescue), runs last
-- The API runs the name tier first and each next tier only when the
-- previous one came up short (see apps/api).
------------------------------------------------------------------

CREATE OR REPLACE VIEW search.core_collections AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  c.slug,
  c.name AS title,
  0.6 * word_similarity(q.s, c.name)
  + 0.4 * least(8 * ts_rank(to_tsvector('english', c.name), q.tsq), 1.0) AS score
FROM collections c CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( q.s <<% c.name
     OR c.name ILIKE '%' || q.s || '%'
     OR to_tsvector('english', c.name) @@ q.tsq );

CREATE OR REPLACE VIEW search.core_categories AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  cat.slug,
  cat.name AS title,
  0.6 * word_similarity(q.s, cat.name)
  + 0.4 * least(8 * ts_rank(to_tsvector('english', cat.name), q.tsq), 1.0) AS score
FROM categories cat CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( q.s <<% cat.name
     OR cat.name ILIKE '%' || q.s || '%'
     OR to_tsvector('english', cat.name) @@ q.tsq );

CREATE OR REPLACE VIEW search.core_subcollections AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  sc.id::text AS key_,
  sc.name AS title,
  0.6 * word_similarity(q.s, sc.name)
  + 0.4 * least(8 * ts_rank(to_tsvector('english', sc.name), q.tsq), 1.0) AS score
FROM subcollections sc CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( q.s <<% sc.name
     OR sc.name ILIKE '%' || q.s || '%'
     OR to_tsvector('english', sc.name) @@ q.tsq );

CREATE OR REPLACE VIEW search.core_subcategories AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  sub.slug,
  sub.name AS title,
  0.6 * word_similarity(q.s, sub.name)
  + 0.4 * least(8 * ts_rank(to_tsvector('english', sub.name), q.tsq), 1.0) AS score
FROM subcategories sub CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( q.s <<% sub.name
     OR sub.name ILIKE '%' || q.s || '%'
     OR to_tsvector('english', sub.name) @@ q.tsq );

-- products, name tier: substring + lexeme on the name. Full score:
-- 0.6 * word_similarity + 0.4 * substring indicator (a literal
-- substring outranks stem-only matches; ts_rank is not evaluated
-- per row here — the lexeme arm contributes via matching).
CREATE OR REPLACE VIEW search.core_products AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  p.slug,
  p.name AS title,
  0.6 * word_similarity(q.s, p.name)
  + 0.4 * CASE WHEN p.name ILIKE '%' || q.s || '%' THEN 1.0 ELSE 0.0 END AS score
FROM products p CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( p.name ILIKE '%' || q.s || '%'
     OR to_tsvector('english', p.name) @@ q.tsq );

-- products, description tier: description matches for products whose
-- name does not match at all. Flat score below every name match,
-- deterministic order via the title tiebreak. No per-row scoring of
-- the description text.
CREATE OR REPLACE VIEW search.core_products_desc AS
WITH q AS (
  SELECT
    NULLIF(current_setting('app.q', true), '') AS s,
    websearch_to_tsquery('english', NULLIF(current_setting('app.q', true), '')) AS tsq
)
SELECT
  p.slug,
  p.name AS title,
  0.35::double precision AS score
FROM products p CROSS JOIN q
WHERE q.s IS NOT NULL
  AND ( p.description ILIKE '%' || q.s || '%'
     OR to_tsvector('english', p.description) @@ q.tsq )
  AND p.name NOT ILIKE '%' || q.s || '%'
  AND NOT (to_tsvector('english', p.name) @@ q.tsq);

-- products, trigram tier: word-similarity against the name only.
-- Typo rescue; runs last and only when the upper tiers are short.
CREATE OR REPLACE VIEW search.core_products_fuzzy AS
WITH q AS (SELECT NULLIF(current_setting('app.q', true), '') AS s)
SELECT
  p.slug,
  p.name AS title,
  0.6 * word_similarity(q.s, p.name) AS score
FROM products p CROSS JOIN q
WHERE q.s IS NOT NULL
  AND q.s <<% p.name;

------------------------------------------------------------------
-- ENRICHED PER-ENTITY VIEWS (what the API returns)
-- Identical column order across all views (required by UNION ALL):
--   type, key, title, breadcrumb, image_url, price, score
-- Enrichment joins sit above the score sort, so ORDER BY score
-- LIMIT n only joins the surviving rows (lazy join plan).
------------------------------------------------------------------

CREATE OR REPLACE VIEW search.collections AS
SELECT
  'collection'::text AS type,
  cc.slug AS key,
  cc.title,
  NULL::text AS breadcrumb,
  NULL::text AS image_url,
  NULL::numeric AS price,
  cc.score
FROM search.core_collections cc;

CREATE OR REPLACE VIEW search.categories AS
SELECT
  'category'::text AS type,
  cc.slug AS key,
  cc.title,
  c.name AS breadcrumb,
  cat.image_url,
  NULL::numeric AS price,
  cc.score
FROM search.core_categories cc
JOIN categories cat ON cat.slug = cc.slug
JOIN collections c ON c.id = cat.collection_id;

CREATE OR REPLACE VIEW search.subcollections AS
SELECT
  'subcollection'::text AS type,
  cc.key_ AS key,
  cc.title,
  c.name || ' / ' || cat.name AS breadcrumb,
  NULL::text AS image_url,
  NULL::numeric AS price,
  cc.score
FROM search.core_subcollections cc
JOIN subcollections sc ON sc.id::text = cc.key_
JOIN categories cat ON cat.slug = sc.category_slug
JOIN collections c ON c.id = cat.collection_id;

CREATE OR REPLACE VIEW search.subcategories AS
SELECT
  'subcategory'::text AS type,
  cc.slug AS key,
  cc.title,
  c.name || ' / ' || cat.name || ' / ' || sc.name AS breadcrumb,
  sub.image_url,
  NULL::numeric AS price,
  cc.score
FROM search.core_subcategories cc
JOIN subcategories sub ON sub.slug = cc.slug
JOIN subcollections sc ON sc.id = sub.subcollection_id
JOIN categories cat ON cat.slug = sc.category_slug
JOIN collections c ON c.id = cat.collection_id;

CREATE OR REPLACE VIEW search.products AS
SELECT
  'product'::text AS type,
  cp.slug AS key,
  cp.title,
  c.name || ' / ' || cat.name || ' / ' || sc.name || ' / ' || sub.name AS breadcrumb,
  p.image_url,
  p.price,
  cp.score
FROM search.core_products cp
JOIN products p ON p.slug = cp.slug
JOIN subcategories sub ON sub.slug = p.subcategory_slug
JOIN subcollections sc ON sc.id = sub.subcollection_id
JOIN categories cat ON cat.slug = sc.category_slug
JOIN collections c ON c.id = cat.collection_id;

CREATE OR REPLACE VIEW search.products_desc AS
SELECT
  'product'::text AS type,
  cp.slug AS key,
  cp.title,
  c.name || ' / ' || cat.name || ' / ' || sc.name || ' / ' || sub.name AS breadcrumb,
  p.image_url,
  p.price,
  cp.score
FROM search.core_products_desc cp
JOIN products p ON p.slug = cp.slug
JOIN subcategories sub ON sub.slug = p.subcategory_slug
JOIN subcollections sc ON sc.id = sub.subcollection_id
JOIN categories cat ON cat.slug = sc.category_slug
JOIN collections c ON c.id = cat.collection_id;

CREATE OR REPLACE VIEW search.products_fuzzy AS
SELECT
  'product'::text AS type,
  cp.slug AS key,
  cp.title,
  c.name || ' / ' || cat.name || ' / ' || sc.name || ' / ' || sub.name AS breadcrumb,
  p.image_url,
  p.price,
  cp.score
FROM search.core_products_fuzzy cp
JOIN products p ON p.slug = cp.slug
JOIN subcategories sub ON sub.slug = p.subcategory_slug
JOIN subcollections sc ON sc.id = sub.subcollection_id
JOIN categories cat ON cat.slug = sc.category_slug
JOIN collections c ON c.id = cat.collection_id;

------------------------------------------------------------------
-- UNIFIED VIEW: per-type quota (app.per_type GUC, default 5) via
-- LIMIT inside each union arm, then one ranked list by score.
-- Product arm is the name tier — the API supplements with
-- search.products_desc / search.products_fuzzy when it comes up
-- short.
------------------------------------------------------------------

CREATE OR REPLACE VIEW search.unified AS
SELECT * FROM (SELECT * FROM search.collections    ORDER BY score DESC, title LIMIT COALESCE(NULLIF(current_setting('app.per_type', true), '')::int, 5)) t
UNION ALL
SELECT * FROM (SELECT * FROM search.categories      ORDER BY score DESC, title LIMIT COALESCE(NULLIF(current_setting('app.per_type', true), '')::int, 5)) t
UNION ALL
SELECT * FROM (SELECT * FROM search.subcollections  ORDER BY score DESC, title LIMIT COALESCE(NULLIF(current_setting('app.per_type', true), '')::int, 5)) t
UNION ALL
SELECT * FROM (SELECT * FROM search.subcategories   ORDER BY score DESC, title LIMIT COALESCE(NULLIF(current_setting('app.per_type', true), '')::int, 5)) t
UNION ALL
SELECT * FROM (SELECT * FROM search.products        ORDER BY score DESC, title LIMIT COALESCE(NULLIF(current_setting('app.per_type', true), '')::int, 5)) t
ORDER BY score DESC;
