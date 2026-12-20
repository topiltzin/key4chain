import "./load-env";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { putImage } from "../src/lib/r2";

// Copies the local sample images, including photos added with demo-image, to the R2 bucket.
async function upload(folder: string): Promise<void> {
  const entries = await readdir(folder, { recursive: true });
  const images = entries.filter((entry) => entry.endsWith(".jpg"));
  for (const name of images) {
    await putImage(name.split(path.sep).join("/"), await readFile(path.join(folder, name)));
  }
  process.stdout.write(`Uploaded ${images.length} images to R2.\n`);
}

upload("public/dev-images").catch((error: Error) => {
  process.stderr.write(
    error.name === "AccessDenied"
      ? "R2 refused the upload. The API token needs Object Read & Write on this bucket.\n"
      : `Upload failed: ${error.message}\n`,
  );
  process.exitCode = 1;
});
