import { eq, sql } from "drizzle-orm";
import type Stripe from "stripe";
import type { Db, Transaction } from "@/db/client";
import { orderItems, orders, products, withdrawals, type Withdrawal } from "@/db/schema";

/** Records that the pieces came back. Stock returns only when they can be sold again. */
export async function recordReturn(db: Db, withdrawalId: string, saleable: boolean) {
  return db.transaction(async (tx) => {
    const [returned] = await tx
      .update(withdrawals)
      .set({ returnedAt: new Date() })
      .where(sql`${withdrawals.id} = ${withdrawalId} and ${withdrawals.returnedAt} is null`)
      .returning();
    if (!returned) return false;
    if (!saleable) return true;
    for (const line of returned.items) {
      const [item] = await tx.select().from(orderItems).where(eq(orderItems.id, line.orderItemId));
      await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${line.quantity}` })
        .where(eq(products.id, item.productId));
    }
    return true;
  });
}

async function plan(tx: Transaction, target: Withdrawal) {
  // Locked, so two refunds cannot both count themselves as the one that completes the order.
  const [order] = await tx.select().from(orders).where(eq(orders.id, target.orderId)).for("update");
  const [withdrawal] = await tx.select().from(withdrawals).where(eq(withdrawals.id, target.id));
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const all = await tx.select().from(withdrawals).where(eq(withdrawals.orderId, order.id));

  const refunded = all.filter((other) => other.refundedAt || other.id === withdrawal.id);
  const quantity = refunded.flatMap((w) => w.items).reduce((sum, line) => sum + line.quantity, 0);
  const completes = quantity === items.reduce((sum, item) => sum + item.quantity, 0);
  const goods = withdrawal.items.reduce((sum, line) => {
    const item = items.find((candidate) => candidate.id === line.orderItemId)!;
    return sum + item.unitPriceCents * line.quantity;
  }, 0);
  const othersOpen = all.some((other) => !other.refundedAt && other.id !== withdrawal.id);
  const earlierStatus = order.shippedAt ? "shipped" : "paid";

  return {
    order,
    withdrawal,
    // Shipping is refunded once everything has been withdrawn (to be confirmed by legal advice).
    cents: goods + (completes ? order.shippingCents : 0),
    status: completes ? "refunded" : othersOpen ? "withdrawal_requested" : earlierStatus,
  } as const;
}

// If an earlier attempt paid but could not be saved, that refund is recorded, not repeated.
async function madeEarlier(
  refunds: Pick<Stripe["refunds"], "list">,
  paymentIntent: string,
  withdrawalId: string,
) {
  const { data } = await refunds.list({ payment_intent: paymentIntent, limit: 100 });
  return data.find(
    (made) => made.metadata?.withdrawalId === withdrawalId && made.status !== "failed",
  );
}

export async function refund(
  db: Db,
  refunds: Pick<Stripe["refunds"], "create" | "list">,
  withdrawalId: string,
): Promise<boolean> {
  const [target] = await db.select().from(withdrawals).where(eq(withdrawals.id, withdrawalId));
  if (!target) return false;
  return db.transaction(async (tx) => {
    const { order, withdrawal, cents, status } = await plan(tx, target);
    if (withdrawal.refundedAt || !order.stripePaymentId) return false;
    const made = await madeEarlier(refunds, order.stripePaymentId, withdrawal.id);
    const created =
      made ??
      (await refunds.create(
        {
          payment_intent: order.stripePaymentId,
          amount: cents,
          metadata: { withdrawalId: withdrawal.id },
        },
        { idempotencyKey: `refund/${withdrawal.id}` },
      ));
    await tx
      .update(withdrawals)
      .set({ refundedAt: new Date(), refundCents: created.amount, stripeRefundId: created.id })
      .where(eq(withdrawals.id, withdrawal.id));
    await tx.update(orders).set({ status }).where(eq(orders.id, order.id));
    return true;
  });
}
