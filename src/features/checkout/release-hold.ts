import { and, eq } from "drizzle-orm";
import type Stripe from "stripe";
import type { Db } from "@/db/client";
import { orders } from "@/db/schema";
import type { HoldCookie } from "./hold-cookie";
import { cancelPendingOrder } from "./stock";

export type Sessions = Stripe["checkout"]["sessions"];

async function closeSession(sessions: Sessions, sessionId: string): Promise<boolean> {
  try {
    await sessions.expire(sessionId);
    return true;
  } catch {
    // Only an open session can be expired. If it is paid (complete), the order must stand.
    const session = await sessions.retrieve(sessionId);
    return session.status === "expired";
  }
}

export async function releaseOwnHold({
  db,
  sessions,
  cookie,
}: {
  db: Db;
  sessions: Sessions;
  cookie: HoldCookie;
}): Promise<void> {
  const orderId = await cookie.read();
  if (!orderId) return;
  const [order] = await db
    .select({ sessionId: orders.stripeSessionId })
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
  if (order && (!order.sessionId || (await closeSession(sessions, order.sessionId)))) {
    await cancelPendingOrder(db, orderId);
  }
  await cookie.clear();
}
