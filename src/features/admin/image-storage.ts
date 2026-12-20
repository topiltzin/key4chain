import { IMAGE_WIDTHS, imageFile } from "@/lib/images";
import { env } from "@/lib/env";
import { deleteObject, purgeCache } from "@/lib/r2";

// Removes every width from R2 and from the CDN cache.
export async function removeImage(key: string): Promise<void> {
  const names = IMAGE_WIDTHS.map((width) => imageFile(key, width));
  await Promise.all(names.map((name) => deleteObject(name)));
  const base = env("r2").NEXT_PUBLIC_IMAGE_BASE_URL;
  // Without a public image address nothing is cached at Cloudflare, so there is nothing to purge.
  if (base) await purgeCache(names.map((name) => `${base}/${name}`));
}
