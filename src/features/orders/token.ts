import { env } from "@/lib/env";
import { isSignedBy, sign } from "@/lib/sign";

export const orderToken = (orderId: string) => sign("order", orderId);

export const isOrderToken = (orderId: string, token: string) => isSignedBy("order", orderId, token);

export function orderLink(orderId: string): string {
  return `${env("app").APP_URL}/orders/${orderId}?token=${orderToken(orderId)}`;
}
