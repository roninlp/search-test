import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

/**
 * Drizzle relations (v1 `defineRelations` syntax) for the NextFaster catalog.
 *
 *   collections  1─┬─* categories 1─┬─* subcollections 1─┬─* subcategories 1─┬─* products
 *
 * Consume them through the relational query builder:
 *
 *   const rows = await db.query.categories.findMany({
 *     with: { subcollections: { with: { subcategories: { with: { products: true } } } } },
 *   });
 */

export const ecommerceRelations = defineRelations(schema, (r) => ({
  collections: {
    categories: r.many.categories(),
  },

  categories: {
    collection: r.one.collections({
      from: r.categories.collectionId,
      to: r.collections.id,
    }),
    subcollections: r.many.subcollections(),
  },

  subcollections: {
    category: r.one.categories({
      from: r.subcollections.categorySlug,
      to: r.categories.slug,
    }),
    subcategories: r.many.subcategories(),
  },

  subcategories: {
    subcollection: r.one.subcollections({
      from: r.subcategories.subcollectionId,
      to: r.subcollections.id,
    }),
    products: r.many.products(),
  },

  products: {
    subcategory: r.one.subcategories({
      from: r.products.subcategorySlug,
      to: r.subcategories.slug,
    }),
  },

  users: {},
}));
