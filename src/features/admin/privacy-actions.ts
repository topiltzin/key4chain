"use server";

import { z } from "zod";
import { db } from "@/db/client";
import { parseForm, type ActionState } from "@/lib/form";
import { logError } from "@/lib/log";
import { stripe } from "@/lib/stripe";
import { requireAdmin } from "./guard";
import { admin as text } from "./messages";
import { eraseBuyer, exportBuyerData } from "./privacy";

const emailSchema = z.object({ email: z.email() });

export async function exportData(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(emailSchema, formData);
  if (parsed.failure) return parsed.failure;
  const data = await exportBuyerData(db(), stripe().customers, parsed.data.email);
  return { ok: true, message: JSON.stringify(data, null, 2), values: parsed.values };
}

export async function eraseBuyerData(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const schema = emailSchema.extend({ confirm: z.literal("on", text.confirmErase) });
  const parsed = parseForm(schema, formData);
  if (parsed.failure) return parsed.failure;
  try {
    await eraseBuyer(db(), stripe().customers, parsed.data.email);
  } catch (error) {
    logError("Erasure failed.", error);
    return { error: text.eraseFailed, values: parsed.values };
  }
  return { ok: true, message: text.erased };
}
