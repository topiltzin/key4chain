"use server";

import { z } from "zod";
import { db } from "@/db/client";
import { parseForm, type ActionState } from "@/lib/form";
import { logError } from "@/lib/log";
import { stripe } from "@/lib/stripe";
import { refreshPages } from "./form";
import { requireAdmin } from "./guard";
import { admin as text } from "./messages";
import { recordReturn, refund } from "./refunds";

export async function markReturned(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const schema = z.object({ withdrawalId: z.uuid(), saleable: z.literal("on").optional() });
  const parsed = parseForm(schema, formData);
  if (parsed.failure) return parsed.failure;
  const { withdrawalId, saleable } = parsed.data;
  if (!(await recordReturn(db(), withdrawalId, saleable === "on"))) {
    return { error: text.wrongState };
  }
  refreshPages();
  return { ok: true, message: text.returnRecorded };
}

export async function refundWithdrawal(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(z.object({ withdrawalId: z.uuid() }), formData);
  if (parsed.failure) return parsed.failure;
  try {
    const done = await refund(db(), stripe().refunds, parsed.data.withdrawalId);
    if (!done) return { error: text.wrongState };
  } catch (error) {
    logError("Refund failed.", error);
    return { error: text.refundFailed };
  }
  refreshPages();
  return { ok: true, message: text.refundDone };
}
