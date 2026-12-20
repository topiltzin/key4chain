"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { formText } from "@/lib/form-messages";
import { db, type Transaction } from "@/db/client";
import { artisans, categoryEnum, labelEnum, productImages, products } from "@/db/schema";
import { publishBlockers } from "@/features/catalog/publish-rules";
import { isUniqueViolation } from "@/lib/postgres";
import { optional, parseForm, required, type ActionState } from "@/lib/form";
import { refreshPages, slugSchema } from "./form";
import { requireAdmin } from "./guard";
import { admin as text } from "./messages";

const productSchema = z.object({
  id: z.uuid().optional(),
  slug: slugSchema,
  name: required(120),
  artisanId: z.uuid(formText.required),
  category: z.enum(categoryEnum.enumValues),
  label: z.enum(labelEnum.enumValues),
  // Euros as typed, stored as whole cents.
  price: z.coerce
    .number()
    .positive()
    .max(100_000)
    .transform((euros) => Math.round(euros * 100)),
  stockAdjustment: z.coerce.number().int().min(-10_000).max(10_000).default(0),
  description: optional(2000),
  size: optional(120),
  materials: optional(300),
  care: optional(300),
  glazeSafety: optional(500),
  foodSafeProof: optional(500),
  safetyInfo: optional(1000),
  manufacturer: optional(300),
  euResponsible: optional(300),
});

class Rejected extends Error {
  constructor(readonly state: ActionState) {
    super("rejected");
  }
}

async function blockersFor(tx: Transaction, productId: string) {
  const [row] = await tx
    .select({ product: products, artisan: artisans })
    .from(products)
    .innerJoin(artisans, eq(products.artisanId, artisans.id))
    .where(eq(products.id, productId));
  if (!row) throw new Rejected({ error: text.notFound });
  const [images] = await tx
    .select({ total: count() })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  return {
    product: row.product,
    blockers: publishBlockers(row.product, row.artisan, images.total),
  };
}

const cannotPublish = (blockers: ReturnType<typeof publishBlockers>): ActionState => ({
  error: [text.cannotPublish, ...blockers.map((blocker) => text.blockers[blocker])].join(" "),
});

async function write(tx: Transaction, input: z.output<typeof productSchema>): Promise<string> {
  const { id, price, stockAdjustment, foodSafeProof, ...rest } = input;
  const fields = { ...rest, priceCents: price, foodSafeProof: foodSafeProof || null };
  if (!id) {
    if (stockAdjustment < 0) throw new Rejected({ error: text.stockRule });
    const [created] = await tx
      .insert(products)
      .values({ ...fields, stock: stockAdjustment })
      .returning({ id: products.id });
    return created.id;
  }
  // Stock moves by a difference, so a sale made while the form was open is not overwritten.
  const updated = await tx
    .update(products)
    .set({ ...fields, stock: sql`${products.stock} + ${stockAdjustment}` })
    .where(and(eq(products.id, id), sql`${products.stock} + ${stockAdjustment} >= 0`))
    .returning({ id: products.id });
  if (updated.length === 0) throw new Rejected({ error: text.stockRule });
  return id;
}

export async function saveProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(productSchema, formData);
  if (parsed.failure) return parsed.failure;
  const { data, values } = parsed;
  try {
    await db().transaction(async (tx) => {
      const id = await write(tx, data);
      const { product, blockers } = await blockersFor(tx, id);
      // A product on sale must keep meeting the publishing rules.
      if (product.status === "published" && blockers.length > 0) {
        throw new Rejected(cannotPublish(blockers));
      }
    });
  } catch (error) {
    if (error instanceof Rejected) return { ...error.state, values };
    if (!isUniqueViolation(error)) throw error;
    return { fieldErrors: { slug: text.slugTaken }, error: text.checkFields, values };
  }
  refreshPages();
  // The adjustment has been applied, so the box goes back to zero.
  return { ok: true, message: text.saved, values: { ...values, stockAdjustment: "0" } };
}

const idSchema = z.object({ id: z.uuid() });

export async function publishProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(idSchema, formData);
  if (parsed.failure) return parsed.failure;
  const { id } = parsed.data;
  try {
    await db().transaction(async (tx) => {
      const { blockers } = await blockersFor(tx, id);
      if (blockers.length > 0) throw new Rejected(cannotPublish(blockers));
      await tx.update(products).set({ status: "published" }).where(eq(products.id, id));
    });
  } catch (error) {
    if (error instanceof Rejected) return error.state;
    throw error;
  }
  refreshPages();
  return { ok: true, message: text.published };
}

export async function archiveProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseForm(idSchema, formData);
  if (parsed.failure) return parsed.failure;
  await db().update(products).set({ status: "archived" }).where(eq(products.id, parsed.data.id));
  refreshPages();
  return { ok: true, message: text.archived };
}
