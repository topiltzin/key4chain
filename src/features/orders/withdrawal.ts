import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db, Transaction } from "@/db/client";
import { orderItems, orders, withdrawals, type Order, type OrderItem } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { logError } from "@/lib/log";
import { withdrawalEmail as text } from "./messages";
import { orderLink } from "./token";

export const WITHDRAWAL_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export const withdrawalSchema = z.object({
  items: z
    .array(z.object({ orderItemId: z.uuid(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(50)
    .refine((items) => new Set(items.map((item) => item.orderItemId)).size === items.length),
  reason: z.string().trim().max(1000).optional(),
});

export type WithdrawalInput = z.infer<typeof withdrawalSchema>;

// Open while the delivery date is unknown, then until 14 days after delivery.
export function withinWindow(order: Pick<Order, "status" | "deliveredAt">, now = new Date()) {
  if (!["paid", "shipped", "withdrawal_requested"].includes(order.status)) return false;
  if (!order.deliveredAt) return true;
  return now.getTime() <= order.deliveredAt.getTime() + WITHDRAWAL_DAYS * DAY_MS;
}

export function quantitiesLeft(
  items: Pick<OrderItem, "id" | "quantity">[],
  earlier: { items: WithdrawalInput["items"] }[],
): Map<string, number> {
  const taken = earlier.flatMap((withdrawal) => withdrawal.items);
  return new Map(
    items.map((item) => [
      item.id,
      item.quantity -
        taken
          .filter((line) => line.orderItemId === item.id)
          .reduce((sum, line) => sum + line.quantity, 0),
    ]),
  );
}

async function record(tx: Transaction, orderId: string, input: WithdrawalInput) {
  // The row lock stops two requests from withdrawing the same piece.
  const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
  if (!order || !withinWindow(order)) return null;
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const earlier = await tx.select().from(withdrawals).where(eq(withdrawals.orderId, orderId));
  const left = quantitiesLeft(items, earlier);
  if (input.items.some((line) => line.quantity > (left.get(line.orderItemId) ?? 0))) return null;

  const [created] = await tx
    .insert(withdrawals)
    .values({ orderId, items: input.items, reason: input.reason || null })
    .returning();
  await tx.update(orders).set({ status: "withdrawal_requested" }).where(eq(orders.id, orderId));
  return { order, items, withdrawal: created };
}

async function acknowledge(db: Db, recorded: NonNullable<Awaited<ReturnType<typeof record>>>) {
  const { order, items, withdrawal } = recorded;
  if (!order.email) return false;
  const lines = withdrawal.items.map((line) => {
    const item = items.find((candidate) => candidate.id === line.orderItemId);
    return `${line.quantity} x ${item?.productName}`;
  });
  const body = [text.body, "", ...lines, "", text.link, orderLink(order.id)].join("\n");
  try {
    await sendEmail(
      { to: order.email, subject: text.subject(order.number), text: body },
      `withdrawal/${withdrawal.id}`,
    );
  } catch (error) {
    // The request stands; staff see that it was not acknowledged.
    logError("Could not acknowledge a withdrawal.", error);
    return false;
  }
  await db
    .update(withdrawals)
    .set({ acknowledgedAt: new Date() })
    .where(eq(withdrawals.id, withdrawal.id));
  return true;
}

/** The caller must already have checked that this person may act on the order. */
export async function requestWithdrawal(db: Db, orderId: string, input: WithdrawalInput) {
  const recorded = await db.transaction((tx) => record(tx, orderId, input));
  if (!recorded) return { ok: false as const };
  return { ok: true as const, acknowledged: await acknowledge(db, recorded) };
}
