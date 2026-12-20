import { and, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { orders } from "@/db/schema";
import { cartSchema } from "@/features/cart/schema";
import { env } from "@/lib/env";
import { logError } from "@/lib/log";
import type { HoldCookie } from "./hold-cookie";
import { CheckoutError, holdStock } from "./hold-stock";
import { releaseOwnHold, type Sessions } from "./release-hold";
import { sessionParams } from "./session-params";
import { cancelPendingOrder, releaseAbandonedHolds } from "./stock";

export type CheckoutResult =
  | { ok: true; data: { url: string } }
  | { ok: false; error: CheckoutError["code"]; items?: string[] };

type Dependencies = {
  db: Db;
  sessions: Sessions;
  cookie: HoldCookie;
  buyer?: { userId: string; customerId?: string };
  clientHash?: string;
};

async function openSession(
  { db, sessions, buyer }: Dependencies,
  hold: Awaited<ReturnType<typeof holdStock>>,
  shippingCents: number,
): Promise<string> {
  const { orderId, lines } = hold;
  const session = await sessions.create(
    sessionParams({
      orderId,
      lines,
      shippingCents,
      appUrl: env("app").APP_URL,
      customerId: buyer?.customerId,
    }),
  );
  const linked = await db
    .update(orders)
    .set({ stripeSessionId: session.id })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
    .returning({ id: orders.id });
  // The hold was released from another tab while the session was being created.
  if (linked.length === 0 || !session.url) {
    await sessions.expire(session.id);
    throw new CheckoutError("unavailable");
  }
  return session.url;
}

export async function startCheckout(
  input: unknown,
  dependencies: Dependencies,
): Promise<CheckoutResult> {
  const parsed = cartSchema.min(1).safeParse(input);
  if (!parsed.success) return { ok: false, error: "unavailable" };
  const { db, cookie } = dependencies;
  let orderId: string | undefined;

  try {
    await releaseOwnHold(dependencies);
    await releaseAbandonedHolds(db);
    const shippingCents = env("shipping").SHIPPING_FEE_CENTS;
    const hold = await holdStock(db, parsed.data, shippingCents, {
      userId: dependencies.buyer?.userId,
      clientHash: dependencies.clientHash,
    });
    orderId = hold.orderId;
    await cookie.write(orderId);
    return { ok: true, data: { url: await openSession(dependencies, hold, shippingCents) } };
  } catch (error) {
    if (orderId) await cancelPendingOrder(db, orderId);
    if (error instanceof CheckoutError) {
      return { ok: false, error: error.code, items: error.items };
    }
    logError("Checkout could not be started.", error);
    return { ok: false, error: "unavailable" };
  }
}
