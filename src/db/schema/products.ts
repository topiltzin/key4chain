import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { artisans } from "./artisans";
import { id, timestamps } from "./columns";

export const categoryEnum = pgEnum("product_category", ["keychain", "earring", "talavera"]);
export const labelEnum = pgEnum("product_label", [
  "certified_talavera",
  "talavera_inspired",
  "hand_painted_ceramic",
]);
export const productStatusEnum = pgEnum("product_status", ["draft", "published", "archived"]);

export const products = pgTable(
  "products",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: categoryEnum("category").notNull(),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents").notNull(),
    stock: integer("stock").notNull().default(0),
    size: text("size").notNull().default(""),
    materials: text("materials").notNull().default(""),
    care: text("care").notNull().default(""),
    label: labelEnum("label").notNull(),
    glazeSafety: text("glaze_safety").notNull().default(""),
    foodSafeProof: text("food_safe_proof"),
    safetyInfo: text("safety_info").notNull().default(""),
    manufacturer: text("manufacturer").notNull().default(""),
    euResponsible: text("eu_responsible").notNull().default(""),
    status: productStatusEnum("status").notNull().default("draft"),
    artisanId: uuid("artisan_id")
      .notNull()
      .references(() => artisans.id),
    ...timestamps(),
  },
  (table) => [
    check("products_price_positive", sql`${table.priceCents} > 0`),
    check("products_stock_not_negative", sql`${table.stock} >= 0`),
    index("products_artisan_idx").on(table.artisanId),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: id(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    altText: text("alt_text").notNull(),
    position: integer("position").notNull().default(0),
    ...timestamps(),
  },
  (table) => [
    check("product_images_alt_required", sql`length(trim(${table.altText})) > 0`),
    index("product_images_product_idx").on(table.productId),
  ],
);

export type Product = typeof products.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
