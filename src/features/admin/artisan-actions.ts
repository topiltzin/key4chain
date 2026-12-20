"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { artisans, products } from "@/db/schema";
import { logError } from "@/lib/log";
import { isUniqueViolation } from "@/lib/postgres";
import { optional, parseForm, required, type ActionState } from "@/lib/form";
import { refreshPages, slugSchema } from "./form";
import { requireAdmin } from "./guard";
import { removeImage } from "./image-storage";
import { admin as text } from "./messages";

const artisanSchema = z
  .object({
    id: z.uuid().optional(),
    slug: slugSchema,
    name: required(80),
    town: required(80),
    craft: required(120),
    story: optional(4000),
    quote: optional(300),
    certifiedTalavera: z.literal("on").optional(),
    certificationReference: optional(120),
    consentGivenAt: z.union([z.literal(""), z.iso.date()]).default(""),
    consentNote: optional(500),
  })
  .refine((value) => !value.consentGivenAt || value.consentNote, {
    path: ["consentNote"],
    message: text.consentNeedsNote,
  });

function columns(input: z.output<typeof artisanSchema>) {
  const { certifiedTalavera, consentGivenAt, ...rest } = input;
  return {
    ...rest,
    certifiedTalavera: certifiedTalavera === "on",
    consentGivenAt: consentGivenAt ? new Date(consentGivenAt) : null,
  };
}

export async function saveArtisan(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(artisanSchema, formData);
  if (parsed.failure) return parsed.failure;
  const { data, values } = parsed;
  try {
    if (data.id) {
      const [current] = await db().select().from(artisans).where(eq(artisans.id, data.id));
      if (!current) return { error: text.notFound, values };
      if (current.consentWithdrawnAt) return { error: text.withdrawnReadOnly, values };
      await db().update(artisans).set(columns(data)).where(eq(artisans.id, data.id));
    } else {
      await db().insert(artisans).values(columns(data));
    }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return { fieldErrors: { slug: text.slugTaken }, error: text.checkFields, values };
  }
  refreshPages();
  return { ok: true, message: text.saved, values };
}

export async function withdrawConsent(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(z.object({ id: z.uuid(), confirm: z.literal("on") }), formData);
  if (parsed.failure) return parsed.failure;
  const { id } = parsed.data;

  const artisan = await db().transaction(async (tx) => {
    const [current] = await tx.select().from(artisans).where(eq(artisans.id, id));
    if (!current) return null;
    await tx
      .update(artisans)
      .set({
        consentWithdrawnAt: current.consentWithdrawnAt ?? new Date(),
        story: null,
        quote: null,
        photoAlt: null,
      })
      .where(eq(artisans.id, id));
    await tx
      .update(products)
      .set({ status: "draft" })
      .where(and(eq(products.artisanId, id), eq(products.status, "published")));
    return current;
  });
  if (!artisan) return { error: text.notFound };
  refreshPages();

  // The key is kept until the files are gone, so a failed deletion can be retried.
  if (artisan.photoKey) {
    try {
      await removeImage(artisan.photoKey);
    } catch (error) {
      logError("Could not delete an artisan photo.", error);
      return { error: text.photoNotDeleted };
    }
    await db().update(artisans).set({ photoKey: null }).where(eq(artisans.id, id));
  }
  return { ok: true, message: text.withdrawn };
}
