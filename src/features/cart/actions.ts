"use server";

import { db } from "@/db/client";
import { checkoutBuyer } from "@/features/checkout/buyer";
import { clientHash } from "@/features/checkout/client-hash";
import { holdCookie } from "@/features/checkout/hold-cookie";
import { releaseOwnHold } from "@/features/checkout/release-hold";
import { startCheckout, type CheckoutResult } from "@/features/checkout/start-checkout";
import { logError } from "@/lib/log";
import { stripe } from "@/lib/stripe";
import { readCartLines, type CartSummary } from "./read-cart";
import { cartSchema } from "./schema";

export async function readCart(input: unknown): Promise<CartSummary | null> {
  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) return null;
  try {
    // Coming back from payment releases the hold, so the shopper never sees a false "sold out".
    if (await holdCookie.read()) {
      await releaseOwnHold({ db: db(), sessions: stripe().checkout.sessions, cookie: holdCookie });
    }
  } catch (error) {
    // The hold still expires by itself, so the cart can be shown anyway.
    logError("Could not release a stock hold.", error);
  }
  try {
    return await readCartLines(db(), parsed.data);
  } catch (error) {
    logError("Could not read the cart.", error);
    return null;
  }
}

export async function beginCheckout(input: unknown): Promise<CheckoutResult> {
  try {
    return await startCheckout(input, {
      buyer: await checkoutBuyer(db(), stripe().customers),
      db: db(),
      sessions: stripe().checkout.sessions,
      cookie: holdCookie,
      clientHash: await clientHash(),
    });
  } catch (error) {
    logError("Checkout is not configured.", error);
    return { ok: false, error: "unavailable" };
  }
}
