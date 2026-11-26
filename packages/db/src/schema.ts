import { sql } from "drizzle-orm";
import {
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Schema mirroring the NextFaster dataset (github.com/ethanniser/NextFaster),
 * loaded into the local `nextfaster` database from the ~300 MB data.sql dump.
 *
 * Catalog hierarchy:
 *   collections -> categories -> subcollections -> subcategories -> products
 *
 * Relations live in `relations.ts` (drizzle `defineRelations` syntax).
 */

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
});

export const categories = pgTable(
  "categories",
  {
    slug: text("slug").primaryKey(),
    name: text("name").notNull(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    imageUrl: text("image_url"),
  },
  (t) => [index("categories_collection_id_idx").on(t.collectionId)],
);

export const subcollections = pgTable(
  "subcollections",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    categorySlug: text("category_slug")
      .notNull()
      .references(() => categories.slug, { onDelete: "cascade" }),
  },
  (t) => [index("subcollections_category_slug_idx").on(t.categorySlug)],
);

export const subcategories = pgTable(
  "subcategories",
  {
    slug: text("slug").primaryKey(),
    name: text("name").notNull(),
    subcollectionId: integer("subcollection_id")
      .notNull()
      .references(() => subcollections.id, { onDelete: "cascade" }),
    imageUrl: text("image_url"),
  },
  (t) => [index("subcategories_subcollection_id_idx").on(t.subcollectionId)],
);

export const products = pgTable(
  "products",
  {
    slug: text("slug").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    price: numeric("price").notNull(),
    subcategorySlug: text("subcategory_slug")
      .notNull()
      .references(() => subcategories.slug, { onDelete: "cascade" }),
    imageUrl: text("image_url"),
  },
  (t) => [
    // Full-text search over product names.
    index("name_search_index").using(
      "gin",
      sql`to_tsvector('english', ${t.name})`,
    ),
    // Trigram similarity search / fast ILIKE over product names (pg_trgm).
    index("name_trgm_index").using("gin", sql`${t.name} gin_trgm_ops`),
    index("products_subcategory_slug_idx").on(t.subcategorySlug),
  ],
);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Collection = typeof collections.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Subcollection = typeof subcollections.$inferSelect;
export type Subcategory = typeof subcategories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type User = typeof users.$inferSelect;
