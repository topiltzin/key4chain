import type Stripe from "stripe";
import { db } from "@/db/client";
import { handleStripeEvent } from "@/features/checkout/webhook";
import { env } from "@/lib/env";
import { logError } from "@/lib/log";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request): Promise<Response> {
  const body = await request.text();
  const secret = env("stripeWebhook").STRIPE_WEBHOOK_SECRET;
  const client = stripe();
  let event: Stripe.Event;
  try {
    const signature = request.headers.get("stripe-signature") ?? "";
    event = client.webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  try {
    await handleStripeEvent({ db: db(), stripe: client }, event);
  } catch (error) {
    // A 500 makes Stripe send the event again.
    logError(`Webhook ${event.type} failed.`, error);
    return new Response("Processing failed", { status: 500 });
  }
  return new Response("ok");
}
