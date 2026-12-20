import "./load-env";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { IMAGE_WIDTHS, imageFile } from "../src/lib/images";
import { putImage } from "../src/lib/r2";

// Puts your own photo on a SAMPLE product or artisan, for local demos only.
const [kind, slug, photo] = process.argv.slice(2);
if (!["products", "artisans"].includes(kind) || !/^[a-z0-9-]+$/.test(slug ?? "") || !photo) {
  process.stderr.write("Usage: npx tsx scripts/demo-image.ts products|artisans <slug> <photo>\n");
  process.exit(1);
}

const useR2 = Boolean(process.env.R2_BUCKET);
const folder = path.join("public/dev-images", kind);
if (!useR2) await mkdir(folder, { recursive: true });
for (const width of IMAGE_WIDTHS) {
  // Square crop, upright, and without the camera and location data of the original.
  const jpeg = await sharp(photo)
    .rotate()
    .resize(width, width, { fit: "cover", position: "attention" })
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();
  const name = imageFile(slug, width);
  if (useR2) await putImage(`${kind}/${name}`, jpeg);
  else await writeFile(path.join(folder, name), jpeg);
}
process.stdout.write(
  `Saved ${kind}/${slug} to ${useR2 ? "R2" : "public/dev-images"}. Reload with Ctrl+Shift+R.\n`,
);
