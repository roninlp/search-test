CREATE TABLE "categories" (
	"slug" text PRIMARY KEY,
	"name" text NOT NULL,
	"collection_id" integer NOT NULL,
	"image_url" text
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"slug" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"slug" text PRIMARY KEY,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"price" numeric NOT NULL,
	"subcategory_slug" text NOT NULL,
	"image_url" text
);
--> statement-breakpoint
CREATE TABLE "subcategories" (
	"slug" text PRIMARY KEY,
	"name" text NOT NULL,
	"subcollection_id" integer NOT NULL,
	"image_url" text
);
--> statement-breakpoint
CREATE TABLE "subcollections" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"category_slug" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY,
	"username" varchar(100) NOT NULL UNIQUE,
	"password_hash" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "categories_collection_id_idx" ON "categories" ("collection_id");--> statement-breakpoint
CREATE INDEX "name_search_index" ON "products" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
CREATE INDEX "name_trgm_index" ON "products" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "products_subcategory_slug_idx" ON "products" ("subcategory_slug");--> statement-breakpoint
CREATE INDEX "subcategories_subcollection_id_idx" ON "subcategories" ("subcollection_id");--> statement-breakpoint
CREATE INDEX "subcollections_category_slug_idx" ON "subcollections" ("category_slug");--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_collection_id_collections_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_subcategory_slug_subcategories_slug_fkey" FOREIGN KEY ("subcategory_slug") REFERENCES "subcategories"("slug") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subcategories" ADD CONSTRAINT "subcategories_subcollection_id_subcollections_id_fkey" FOREIGN KEY ("subcollection_id") REFERENCES "subcollections"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subcollections" ADD CONSTRAINT "subcollections_category_slug_categories_slug_fkey" FOREIGN KEY ("category_slug") REFERENCES "categories"("slug") ON DELETE CASCADE;