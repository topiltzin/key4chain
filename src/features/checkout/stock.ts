import { and, asc, eq, isNull, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { orderItems, orders, products } from "@/db/schema";

// Expires a pending order and returns its pieces to stock. The status condition makes it run once.
export async function cancelPendingOrder(db: Db, orderId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const cancelled = await tx
      .update(orders)
      .set({ status: "expired", clientHash: null })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
      .returning({ id: orders.id });
    if (cancelled.length === 0) return false;

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId))
      // Same lock order as checkout, so two transactions cannot deadlock.
      .orderBy(asc(orderItems.productId));
    for (const item of items) {
      await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${item.quantity}` })
        .where(eq(products.id, item.productId));
    }
    return true;
  });
}

// Longer than any live payment session, so only holds that can never be paid are old enough.
const ABANDONED_MS = 40 * 60 * 1000;

// If checkout died before creating a payment session, no expiry event will ever come.
export async function releaseAbandonedHolds(db: Db): Promise<void> {
  const abandoned = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.status, "pending"),
        isNull(orders.stripeSessionId),
        lt(orders.createdAt, new Date(Date.now() - ABANDONED_MS)),
      ),
    );
  for (const order of abandoned) await cancelPendingOrder(db, order.id);
}
