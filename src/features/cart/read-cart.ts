import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { artisans, products } from "@/db/schema";
import { firstImages, onSale } from "@/features/catalog/queries";
import { env } from "@/lib/env";
import type { CartItem } from "./schema";

async function productsFor(db: Db, ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select({ product: products, artisanName: artisans.name })
    .from(products)
    .innerJoin(artisans, eq(products.artisanId, artisans.id))
    .where(and(onSale, inArray(products.id, ids)));
}

// Prices and stock always come from the database, never from the browser.
export async function readCartLines(db: Db, items: CartItem[]) {
  const ids = items.map((item) => item.productId);
  const rows = await productsFor(db, ids);
  const images = await firstImages(db, ids);
  const byId = new Map(rows.map((row) => [row.product.id, row]));

  const lines = items.flatMap((item) => {
    const row = byId.get(item.productId);
    if (!row || row.product.stock === 0) return [];
    const { product, artisanName } = row;
    const quantity = Math.min(item.quantity, product.stock);
    const image = images.get(product.id);
    return {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      artisanName,
      unitPriceCents: product.priceCents,
      quantity,
      stock: product.stock,
      imageKey: image?.key,
      imageAlt: image?.altText ?? "",
      priceChanged: product.priceCents !== item.unitPriceCents,
      quantityReduced: quantity < item.quantity,
    };
  });
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  const shippingCents = lines.length > 0 ? env("shipping").SHIPPING_FEE_CENTS : 0;

  return {
    lines,
    removed: items.length - lines.length,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}

export type CartSummary = Awaited<ReturnType<typeof readCartLines>>;
