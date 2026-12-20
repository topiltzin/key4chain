import { and, desc, eq, ne, or } from "drizzle-orm";
import type { Db } from "@/db/client";
import { addresses, orders, type Order } from "@/db/schema";

export type AccountUser = { id: string; email: string; emailVerified: boolean };

// Guest orders are matched by email only once that email is proven to be theirs.
function ownedBy(user: AccountUser) {
  const byId = eq(orders.userId, user.id);
  return user.emailVerified ? or(byId, eq(orders.email, user.email.toLowerCase())) : byId;
}

export function isOwner(order: Pick<Order, "userId" | "email">, user: AccountUser): boolean {
  if (order.userId === user.id) return true;
  return user.emailVerified && order.email === user.email.toLowerCase();
}

export function accountOrders(db: Db, user: AccountUser) {
  return db
    .select()
    .from(orders)
    .where(and(ownedBy(user), ne(orders.status, "expired"), ne(orders.status, "pending")))
    .orderBy(desc(orders.createdAt))
    .limit(100);
}

export function accountAddresses(db: Db, userId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.createdAt))
    .limit(20);
}
