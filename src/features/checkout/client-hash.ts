import { headers } from "next/headers";
import { sign } from "@/lib/sign";

// Vercel sets x-forwarded-for itself. Only a keyed hash of the address is ever stored.
export async function clientHash(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "unknown";
  return sign("client", forwarded.split(",")[0].trim());
}
