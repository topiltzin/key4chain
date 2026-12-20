import "../../scripts/load-env";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { env } from "../lib/env";
import { IMAGE_WIDTHS, imageFile } from "../lib/images";
import { putImage } from "../lib/r2";
import { placeholderSvg, type Art } from "./placeholder-art";
import { createDb, isLocalDatabase } from "./client";
import { artisans, productImages, products } from "./schema";
import { sampleArtisans, sampleProducts } from "./seed-data";

// Uploading is only useful when the images also have a public address.
const useR2 = Boolean(process.env.R2_BUCKET && process.env.NEXT_PUBLIC_IMAGE_BASE_URL);

function artFor(slug: string): Art {
  if (slug.includes("bowl")) return "bowl";
  if (slug.includes("earrings")) return "drops";
  if (slug.includes("alebrije")) return "carving";
  return /woven|tassel/.test(slug) ? "cord" : "tile";
}

async function uploadPlaceholder(key: string, art: Art, color: string): Promise<void> {
  for (const width of IMAGE_WIDTHS) {
    const svg = placeholderSvg(art, color, width);
    const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
    const name = imageFile(key, width);
    if (useR2) {
      await putImage(name, jpeg);
    } else {
      const file = path.join("public/dev-images", name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, jpeg);
    }
  }
}

// `npm run db:seed -- --images` redraws the sample artwork without touching the database.
async function redrawImages(): Promise<void> {
  for (const { slug, color } of sampleArtisans) {
    await uploadPlaceholder(`artisans/${slug}`, "portrait", color);
  }
  for (const { slug, color } of sampleProducts) {
    await uploadPlaceholder(`products/${slug}`, artFor(slug), color);
  }
  console.log("Sample artwork redrawn.");
}

async function seed(): Promise<void> {
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to seed sample content in production.");
  }
  const url = env("database").DATABASE_URL;
  // Images written to disk only show when the app runs on this machine.
  const appIsLocal = isLocalDatabase(process.env.APP_URL || url);
  if (!useR2 && !appIsLocal) {
    throw new Error("Set the development R2 variables before seeding for a deployed site.");
  }

  const { db, close } = createDb(url);
  try {
    if ((await db.select({ id: artisans.id }).from(artisans).limit(1)).length > 0) {
      console.log("The database already has artisans; nothing seeded.");
      return;
    }
    const artisanIds = new Map<string, string>();
    for (const { color, ...artisan } of sampleArtisans) {
      const photoKey = `artisans/${artisan.slug}`;
      await uploadPlaceholder(photoKey, "portrait", color);
      const [row] = await db
        .insert(artisans)
        .values({ ...artisan, photoKey, consentGivenAt: new Date() })
        .returning({ id: artisans.id });
      artisanIds.set(artisan.slug, row.id);
    }
    for (const { color, artisanSlug, ...product } of sampleProducts) {
      const key = `products/${product.slug}`;
      await uploadPlaceholder(key, artFor(product.slug), color);
      const [row] = await db
        .insert(products)
        .values({ ...product, artisanId: artisanIds.get(artisanSlug)!, status: "published" })
        .returning({ id: products.id });
      await db
        .insert(productImages)
        .values({ productId: row.id, key, altText: `Sample placeholder for ${product.name}` });
    }
    console.log(`Seeded sample content (images: ${useR2 ? "R2" : "public/dev-images"}).`);
  } finally {
    await close();
  }
}

await (process.argv.includes("--images") ? redrawImages() : seed());
