"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { logError } from "@/lib/log";
import { mayAccessOrder } from "./access";
import { getOrder } from "./queries";
import { requestWithdrawal, withdrawalSchema } from "./withdrawal";

const requestSchema = withdrawalSchema.extend({
  orderId: z.uuid(),
  token: z.string().max(100).optional(),
  // Set only by the second, explicit step.
  confirmed: z.literal(true),
});

export async function submitWithdrawal(input: unknown) {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const { orderId, token, items, reason } = parsed.data;
  try {
    const found = await getOrder(db(), orderId);
    if (!found || !(await mayAccessOrder(found.order, token))) return { ok: false as const };
    const result = await requestWithdrawal(db(), orderId, { items, reason });
    revalidatePath(`/orders/${orderId}`);
    return result;
  } catch (error) {
    logError("Could not record a withdrawal.", error);
    return { ok: false as const };
  }
}
