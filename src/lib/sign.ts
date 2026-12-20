import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

// `purpose` keeps a signature made for one use from being accepted for another.
export function sign(purpose: string, value: string): string {
  return createHmac("sha256", env("orderLink").ORDER_LINK_SECRET)
    .update(`${purpose}:${value}`)
    .digest("base64url");
}

export function isSignedBy(purpose: string, value: string, signature: string): boolean {
  const expected = Buffer.from(sign(purpose, value));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
