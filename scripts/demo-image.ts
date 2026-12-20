import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { IMAGE_WIDTHS, imageFile } from "../src/lib/images";

// Puts your own photo on a SAMPLE product or artisan, for local demos only.
const [kind, slug, photo] = process.argv.slice(2);
if (!["products", "artisans"].includes(kind) || !/^[a-z0-9-]+$/.test(slug ?? "") || !photo) {
  process.stderr.write("Usage: npx tsx scripts/demo-image.ts products|artisans <slug> <photo>\n");
  process.exit(1);
}

const folder = path.join("public/dev-images", kind);
await mkdir(folder, { recursive: true });
for (const width of IMAGE_WIDTHS) {
  // Square crop, upright, and without the camera and location data of the original.
  await sharp(photo)
    .rotate()
    .resize(width, width, { fit: "cover", position: "attention" })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(path.join(folder, imageFile(slug, width)));
}
process.stdout.write(`Saved ${kind}/${slug}. Reload the page with Ctrl+Shift+R.\n`);
