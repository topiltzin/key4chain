import { getImage } from "@/lib/r2";
import { logError } from "@/lib/log";

// Only the names the store itself writes can be requested, never an arbitrary bucket key.
const IMAGE_NAME = /^(products|artisans)\/[a-z0-9-]+(\/[a-z0-9-]+)?-(480|960|1600)\.jpg$/;
// An hour in the browser and a day in the CDN, so a replaced or deleted photo does not linger.
const CACHE = "public, max-age=3600, s-maxage=86400";

export async function GET(request: Request, context: RouteContext<"/images/[...path]">) {
  const name = (await context.params).path.join("/");
  if (!IMAGE_NAME.test(name)) return new Response("Not found", { status: 404 });
  // Off Vercel, anything not in R2 comes from the files the seed wrote to disk.
  const onDisk = () => Response.redirect(new URL(`/dev-images/${name}`, request.url));
  if (!process.env.R2_BUCKET) return onDisk();
  try {
    const body = await getImage(name);
    if (!body) {
      return process.env.VERCEL ? new Response("Not found", { status: 404 }) : onDisk();
    }
    return new Response(body, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": CACHE },
    });
  } catch (error) {
    logError("Could not read an image from storage.", error);
    return new Response("Image unavailable", { status: 502 });
  }
}
