import { and, eq, inArray, or, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { addresses, orderItems, orders, user, withdrawals, type Order } from "@/db/schema";
import { deleteUserData } from "@/features/accounts/delete-account";
import {
  deleteStripeCustomers,
  findStripeCustomers,
  type Customers,
} from "@/features/accounts/stripe-customers";
import { WITHDRAWAL_DAYS } from "@/features/orders/withdrawal";

async function findBuyer(db: Db, email: string) {
  const address = email.trim().toLowerCase();
  const [account] = await db.select().from(user).where(eq(user.email, address));
  const theirs = await db
    .select()
    .from(orders)
    .where(or(eq(orders.email, address), account ? eq(orders.userId, account.id) : undefined));
  return { account, orders: theirs, orderIds: theirs.map((order) => order.id) };
}

/** Everything held about one buyer, for an access request. */
export async function exportBuyerData(db: Db, customers: Customers, email: string) {
  const found = await findBuyer(db, email);
  const ids = found.orderIds;
  return {
    account: found.account ?? null,
    stripeCustomers: await findStripeCustomers(customers, email),
    addresses: found.account
      ? await db.select().from(addresses).where(eq(addresses.userId, found.account.id))
      : [],
    orders: found.orders,
    orderItems: ids.length
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
      : [],
    withdrawals: ids.length
      ? await db.select().from(withdrawals).where(inArray(withdrawals.orderId, ids))
      : [],
  };
}

// Nothing more can happen on the order, so it no longer needs a way to reach the buyer.
function isClosed(order: Order): boolean {
  const windowMs = WITHDRAWAL_DAYS * 24 * 60 * 60 * 1000;
  if (order.status === "refunded") return true;
  const delivered = order.deliveredAt?.getTime();
  return order.status === "shipped" && !!delivered && Date.now() > delivered + windowMs;
}

/**
 * Removes the account, unpaid orders and free text. Paid orders stay as tax records (name,
 * address, items, amounts); their email is removed once the order is closed.
 */
export async function eraseBuyer(db: Db, customers: Customers, email: string): Promise<void> {
  // First, so a Stripe failure stops the erasure and it can be run again.
  await deleteStripeCustomers(customers, email);
  const found = await findBuyer(db, email);
  if (found.account) await deleteUserData(db, found.account.id);
  if (found.orderIds.length === 0) return;
  const closed = found.orders.filter(isClosed).map((order) => order.id);
  await db.transaction(async (tx) => {
    await tx
      .delete(orders)
      .where(and(inArray(orders.id, found.orderIds), sql`${orders.status} = 'expired'`));
    await tx
      .update(withdrawals)
      .set({ reason: null })
      .where(inArray(withdrawals.orderId, found.orderIds));
    if (closed.length > 0) {
      await tx.update(orders).set({ email: null }).where(inArray(orders.id, closed));
    }
  });
}
