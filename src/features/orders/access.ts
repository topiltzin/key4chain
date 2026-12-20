import type { Order } from "@/db/schema";
import { isOwner } from "@/features/accounts/queries";
import { currentUser } from "@/lib/session";
import { isOrderToken } from "./token";

/** A valid emailed token, or the signed-in owner. */
export async function mayAccessOrder(order: Order, token: unknown): Promise<boolean> {
  if (typeof token === "string" && isOrderToken(order.id, token)) return true;
  const user = await currentUser();
  return user !== null && isOwner(order, user);
}
