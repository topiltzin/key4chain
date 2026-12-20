"use server";

import { randomUUID } from "node:crypto";
import { count, eq, max } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { artisans, productImages, products } from "@/db/schema";
import { IMAGE_WIDTHS, imageFile, MAX_IMAGE_BYTES } from "@/lib/images";
import { logError } from "@/lib/log";
import { deleteObject, headObject, presignPut } from "@/lib/r2";
import { refreshPages } from "./form";
import { requireAdmin } from "./guard";
import { removeImage } from "./image-storage";
import { admin as text } from "./messages";

const ownerSchema = z.object({ type: z.enum(["product", "artisan"]), id: z.uuid() });
type Owner = z.infer<typeof ownerSchema>;
type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const failed = { ok: false, error: text.uploadFailed } as const;
const prefix = (owner: Owner) => `${owner.type}s/${owner.id}/`;

async function ownerExists(owner: Owner): Promise<boolean> {
  const table = owner.type === "product" ? products : artisans;
  const rows = await db().select({ id: table.id }).from(table).where(eq(table.id, owner.id));
  return rows.length > 0;
}

export async function requestImageUpload(
  input: unknown,
): Promise<Result<{ key: string; urls: Record<number, string> }>> {
  await requireAdmin();
  const owner = ownerSchema.safeParse(input);
  if (!owner.success || !(await ownerExists(owner.data))) return failed;
  const key = `${prefix(owner.data)}${randomUUID()}`;
  const urls = await Promise.all(
    IMAGE_WIDTHS.map(async (width) => [width, await presignPut(imageFile(key, width))]),
  );
  return { ok: true, data: { key, urls: Object.fromEntries(urls) } };
}

// R2 cannot enforce a size limit on a signed upload, so every object is checked afterwards.
async function uploadIsValid(key: string): Promise<boolean> {
  const heads = await Promise.all(IMAGE_WIDTHS.map((width) => headObject(imageFile(key, width))));
  return heads.every(
    (head) => head?.type === "image/jpeg" && (head.size ?? Infinity) <= MAX_IMAGE_BYTES,
  );
}

async function attach(owner: Owner, key: string, altText: string): Promise<void> {
  if (owner.type === "product") {
    const [last] = await db()
      .select({ position: max(productImages.position) })
      .from(productImages)
      .where(eq(productImages.productId, owner.id));
    await db()
      .insert(productImages)
      .values({ productId: owner.id, key, altText, position: (last.position ?? -1) + 1 });
    return;
  }
  const [artisan] = await db().select().from(artisans).where(eq(artisans.id, owner.id));
  // A withdrawn artisan must not get a photo back.
  if (artisan.consentWithdrawnAt) throw new Error("Consent was withdrawn.");
  await db()
    .update(artisans)
    .set({ photoKey: key, photoAlt: altText })
    .where(eq(artisans.id, owner.id));
  if (artisan.photoKey) await removeImage(artisan.photoKey);
}

const confirmSchema = z.object({
  owner: ownerSchema,
  key: z.string().max(200),
  altText: z.string().trim().min(1).max(200),
});

export async function confirmImageUpload(input: unknown): Promise<Result> {
  await requireAdmin();
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: text.badImage };
  const { owner, key, altText } = parsed.data;
  // Only a key issued for this owner can be attached to it.
  const issued =
    key.startsWith(prefix(owner)) && z.uuid().safeParse(key.slice(prefix(owner).length));
  if (!issued || !issued.success) return failed;

  try {
    if (!(await uploadIsValid(key))) {
      await Promise.all(IMAGE_WIDTHS.map((width) => deleteObject(imageFile(key, width))));
      return failed;
    }
    await attach(owner, key, altText);
  } catch (error) {
    logError("Could not save an uploaded image.", error);
    return failed;
  }
  refreshPages();
  return { ok: true, data: undefined };
}

export async function deleteImage(id: unknown): Promise<Result> {
  await requireAdmin();
  const imageId = z.uuid().safeParse(id);
  if (!imageId.success) return { ok: false, error: text.notFound };
  const [row] = await db()
    .select({ image: productImages, status: products.status })
    .from(productImages)
    .innerJoin(products, eq(productImages.productId, products.id))
    .where(eq(productImages.id, imageId.data));
  if (!row) return { ok: false, error: text.notFound };
  const [images] = await db()
    .select({ total: count() })
    .from(productImages)
    .where(eq(productImages.productId, row.image.productId));
  if (row.status === "published" && images.total === 1) return { ok: false, error: text.lastPhoto };

  try {
    await removeImage(row.image.key);
  } catch (error) {
    logError("Could not delete an image.", error);
    return { ok: false, error: text.uploadFailed };
  }
  await db().delete(productImages).where(eq(productImages.id, imageId.data));
  refreshPages();
  return { ok: true, data: undefined };
}
