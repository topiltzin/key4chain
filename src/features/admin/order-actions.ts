"use server";

import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { orders, type Order } from "@/db/schema";
import { orderLink } from "@/features/orders/token";
import { sendEmail } from "@/lib/email";
import { logError } from "@/lib/log";
import { parseForm, required, type ActionState } from "@/lib/form";
import { refreshPages } from "./form";
import { requireAdmin } from "./guard";
import { admin as text, shippedEmail } from "./messages";

async function emailShipment(order: Order): Promise<void> {
  if (!order.email) return;
  const body = [
    shippedEmail.body,
    shippedEmail.tracking(order.trackingReference ?? ""),
    "",
    shippedEmail.link,
    orderLink(order.id),
  ].join("\n");
  await sendEmail(
    { to: order.email, subject: shippedEmail.subject(order.number), text: body },
    `order-shipped/${order.id}`,
  );
}

export async function markShipped(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(z.object({ id: z.uuid(), tracking: required(120) }), formData);
  if (parsed.failure) return parsed.failure;
  const { id, tracking } = parsed.data;
  const [order] = await db()
    .update(orders)
    .set({
      // An open withdrawal stays visible after the other pieces are sent.
      status: sql`case when ${orders.status} = 'paid' then 'shipped'::order_status else ${orders.status} end`,
      shippedAt: new Date(),
      trackingReference: tracking,
    })
    .where(
      and(
        eq(orders.id, id),
        inArray(orders.status, ["paid", "withdrawal_requested"]),
        isNull(orders.shippedAt),
      ),
    )
    .returning();
  if (!order) return { error: text.wrongState, values: parsed.values };
  refreshPages();
  try {
    await emailShipment(order);
  } catch (error) {
    logError("Could not send a shipping email.", error);
    return { error: text.shippedNoEmail };
  }
  return { ok: true, message: text.shipped };
}

export async function markDelivered(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(z.object({ id: z.uuid() }), formData);
  if (parsed.failure) return parsed.failure;
  const updated = await db()
    .update(orders)
    .set({ deliveredAt: new Date() })
    .where(
      and(eq(orders.id, parsed.data.id), isNotNull(orders.shippedAt), isNull(orders.deliveredAt)),
    )
    .returning({ id: orders.id });
  if (updated.length === 0) return { error: text.wrongState };
  refreshPages();
  return { ok: true, message: text.delivered };
}
