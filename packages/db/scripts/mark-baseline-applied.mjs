// Marks the baseline drizzle migration as applied on a database that
// was populated by the raw NextFaster dump (db:import) — the dump
// already creates the six base tables, so `db:migrate` must skip the
// baseline and only apply newer migrations (the search schema).
//
// Usage: pnpm --filter @repo/db db:baseline
import crypto from "node:crypto";
import fs from "node:fs";
import { join } from "node:path";
import pg from "pg";

const outDir = new URL("../drizzle", import.meta.url).pathname;
const folders = fs
  .readdirSync(outDir)
  .filter((f) => fs.existsSync(join(outDir, f, "migration.sql")))
  .sort();

const first = folders[0];
if (!first) {
  console.error("No migration folders found in drizzle/");
  process.exit(1);
}

const hash = crypto
  .createHash("sha256")
  .update(fs.readFileSync(join(outDir, first, "migration.sql")))
  .digest("hex");

const s = first.slice(0, 14);
const millis = Date.UTC(
  +s.slice(0, 4),
  +s.slice(4, 6) - 1,
  +s.slice(6, 8),
  +s.slice(8, 10),
  +s.slice(10, 12),
  +s.slice(12, 14),
);

const url =
  process.env.DATABASE_URL ??
  "postgresql://postgres:mypassword@drizzle-postgres.kiri.localhost/nextfaster";

const client = new pg.Client({ connectionString: url });
await client.connect();

const { rows } = await client.query(
  "SELECT 1 FROM drizzle.__drizzle_migrations WHERE name = $1",
  [first],
);
if (rows.length === 0) {
  await client.query(
    "INSERT INTO drizzle.__drizzle_migrations (hash, created_at, name) VALUES ($1, $2, $3)",
    [hash, millis, first],
  );
  console.log(`Marked baseline "${first}" as applied.`);
} else {
  console.log(`Baseline "${first}" is already recorded.`);
}
await client.end();
