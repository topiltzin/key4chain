import { randomBytes } from "node:crypto";
import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import type { Db, Transaction } from "@/db/client";
import { artisans, orderItems, orders, products } from "@/db/schema";
import { MAX_HOLDS_PER_CLIENT, MAX_UNITS, type CartItem } from "@/features/cart/schema";
import { onSale } from "@/features/catalog/queries";

export class CheckoutError extends Error {
  constructor(
    readonly code: "sold_out" | "price_changed" | "too_many" | "unavailable",
    readonly items: string[] = [],
  ) {
    super(code);
  }
}

const NUMBER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function orderNumber(): string {
  const code = [...randomBytes(8)].map((byte) => NUMBER_ALPHABET[byte % 32]).join("");
  return `K4C-${code}`;
}

async function findForSale(tx: Transaction, items: CartItem[]) {
  const rows = await tx
    .select({ product: products, artisanName: artisans.name })
    .from(products)
    .innerJoin(artisans, eq(products.artisanId, artisans.id))
    .where(
      and(
        onSale,
        inArray(
          products.id,
          items.map((item) => item.productId),
        ),
      ),
    );
  if (rows.length !== items.length) throw new CheckoutError("unavailable");
  const byId = new Map(rows.map((row) => [row.product.id, row]));
  // Sorted so concurrent checkouts lock rows in the same order.
  return [...items]
    .sort((a, b) => a.productId.localeCompare(b.productId))
    .map((item) => ({ ...item, ...byId.get(item.productId)! }));
}

async function takeStock(tx: Transaction, lines: Awaited<ReturnType<typeof findForSale>>) {
  const soldOut: string[] = [];
  for (const { product, quantity } of lines) {
    // One conditional update, so two buyers can never both take the last piece.
    const taken = await tx
      .update(products)
      .set({ stock: sql`${products.stock} - ${quantity}` })
      .where(and(eq(products.id, product.id), gte(products.stock, quantity)))
      .returning({ id: products.id });
    if (taken.length === 0) soldOut.push(product.name);
  }
  if (soldOut.length > 0) throw new CheckoutError("sold_out", soldOut);
}

async function limitHolds(tx: Transaction, items: CartItem[], clientHash?: string) {
  if (items.reduce((units, item) => units + item.quantity, 0) > MAX_UNITS) {
    throw new CheckoutError("too_many");
  }
  if (!clientHash) return;
  // One at a time per client, so parallel requests cannot all pass the count.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${clientHash}))`);
  const [open] = await tx
    .select({ total: count() })
    .from(orders)
    .where(and(eq(orders.clientHash, clientHash), eq(orders.status, "pending")));
  if (open.total >= MAX_HOLDS_PER_CLIENT) throw new CheckoutError("too_many");
}

/** Holds the stock and creates the pending order, or changes nothing at all. */
export async function holdStock(
  db: Db,
  items: CartItem[],
  shippingCents: number,
  buyer: { userId?: string; clientHash?: string } = {},
) {
  return db.transaction(async (tx) => {
    await limitHolds(tx, items, buyer.clientHash);
    const lines = await findForSale(tx, items);
    if (lines.some((line) => line.product.priceCents !== line.unitPriceCents)) {
      throw new CheckoutError("price_changed");
    }
    await takeStock(tx, lines);

    const subtotalCents = lines.reduce((sum, l) => sum + l.product.priceCents * l.quantity, 0);
    const [order] = await tx
      .insert(orders)
      .values({
        number: orderNumber(),
        userId: buyer.userId,
        clientHash: buyer.clientHash,
        subtotalCents,
        shippingCents,
        totalCents: subtotalCents + shippingCents,
      })
      .returning({ id: orders.id });
    const snapshots = lines.map((line) => ({
      orderId: order.id,
      productId: line.product.id,
      quantity: line.quantity,
      unitPriceCents: line.product.priceCents,
      productName: line.product.name,
      artisanName: line.artisanName,
    }));
    await tx.insert(orderItems).values(snapshots);
    return { orderId: order.id, lines: snapshots };
  });
}
