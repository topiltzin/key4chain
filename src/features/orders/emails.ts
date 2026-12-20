import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { orderItems, orders } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { formatEuros } from "@/lib/money";
import { confirmationEmail as text, order as orderText } from "./messages";
import { orderLink } from "./token";

/** Sends the confirmation unless it was already sent. A failure throws, so the caller retries. */
export async function sendOrderConfirmation(db: Db, orderId: string): Promise<void> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order?.email || order.confirmationSentAt) return;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));

  const lines = items.map(
    (item) =>
      `${item.quantity} x ${item.productName} ${orderText.by(item.artisanName)}: ` +
      formatEuros(item.unitPriceCents * item.quantity),
  );
  const body = [
    text.intro,
    "",
    ...lines,
    `${orderText.shipping}: ${formatEuros(order.shippingCents)}`,
    text.total(formatEuros(order.totalCents)),
    "",
    text.link,
    orderLink(order.id),
  ].join("\n");

  await sendEmail(
    { to: order.email, subject: text.subject(order.number), text: body },
    `order-confirmation/${order.id}`,
  );
  await db.update(orders).set({ confirmationSentAt: new Date() }).where(eq(orders.id, order.id));
}
