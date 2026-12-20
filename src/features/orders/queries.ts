import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { orderItems, orders } from "@/db/schema";

export async function getOrder(db: Db, orderId: string) {
  if (!z.uuid().safeParse(orderId).success) return null;
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { order, items };
}
