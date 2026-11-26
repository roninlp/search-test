import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { ecommerceRelations } from "./relations";

/**
 * Local dev default — override with `DATABASE_URL` (see packages/db/.env).
 * The `nextfaster` database holds the NextFaster dataset, restored from
 * data/data.zip of github.com/ethanniser/NextFaster (~300 MB, 1M+ products).
 */
export const DEFAULT_DATABASE_URL =
  "postgresql://postgres:mypassword@drizzle-postgres.kiri.localhost/nextfaster";

export const DATABASE_URL =
  process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL;

export function createDb(url: string = DATABASE_URL) {
  return drizzle(url, { relations: ecommerceRelations });
}

/** Shared app database instance (lazy connection pool). */
export const db = createDb();

export { schema, ecommerceRelations };
