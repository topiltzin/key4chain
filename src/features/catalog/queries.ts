import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { artisans, productImages, products, type ProductImage } from "@/db/schema";

// A product is on sale only when published and its artisan's consent still stands.
export const onSale = and(
  eq(products.status, "published"),
  isNotNull(artisans.consentGivenAt),
  isNull(artisans.consentWithdrawnAt),
);

const filterSchema = z.object({
  category: z.enum(["keychain", "earring", "talavera"]).optional().catch(undefined),
  artisan: z.string().max(80).optional().catch(undefined),
  q: z.string().trim().max(80).optional().catch(undefined),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest").catch("newest"),
});

export type CatalogFilters = z.infer<typeof filterSchema>;

export const parseFilters = (input: unknown): CatalogFilters => filterSchema.parse(input);

const orderings = {
  newest: desc(products.createdAt),
  price_asc: asc(products.priceCents),
  price_desc: desc(products.priceCents),
};

export async function firstImages(db: Db, ids: string[]): Promise<Map<string, ProductImage>> {
  if (ids.length === 0) return new Map();
  const images = await db
    .select()
    .from(productImages)
    .where(inArray(productImages.productId, ids))
    .orderBy(desc(productImages.position));
  // Later entries win, so the lowest position is kept.
  return new Map(images.map((image) => [image.productId, image]));
}

export async function listProducts(db: Db, filters: CatalogFilters, limit = 200) {
  const term = filters.q ? `%${filters.q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  const rows = await db
    .select({ product: products, artisanName: artisans.name, artisanSlug: artisans.slug })
    .from(products)
    .innerJoin(artisans, eq(products.artisanId, artisans.id))
    .where(
      and(
        onSale,
        filters.category && eq(products.category, filters.category),
        filters.artisan ? eq(artisans.slug, filters.artisan) : undefined,
        term ? or(ilike(products.name, term), ilike(products.description, term)) : undefined,
      ),
    )
    .orderBy(orderings[filters.sort])
    .limit(limit);
  const images = await firstImages(
    db,
    rows.map((row) => row.product.id),
  );
  return rows.map((row) => ({ ...row, image: images.get(row.product.id) }));
}

export type ProductCardData = Awaited<ReturnType<typeof listProducts>>[number];

export async function getProduct(db: Db, slug: string) {
  const [row] = await db
    .select({ product: products, artisan: artisans })
    .from(products)
    .innerJoin(artisans, eq(products.artisanId, artisans.id))
    .where(and(onSale, eq(products.slug, slug)));
  if (!row) return null;
  const images = await db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, row.product.id))
    .orderBy(asc(productImages.position));
  return { ...row, images };
}
