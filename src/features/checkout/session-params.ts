import type Stripe from "stripe";
import { EU_COUNTRIES } from "@/lib/eu";

// Stripe requires at least 30 minutes; the extra minute absorbs clock differences.
const HOLD_SECONDS = 31 * 60;

type Line = { productName: string; unitPriceCents: number; quantity: number };

export function sessionParams({
  orderId,
  lines,
  shippingCents,
  appUrl,
  customerId,
}: {
  orderId: string;
  lines: Line[];
  shippingCents: number;
  appUrl: string;
  customerId?: string;
}): Stripe.Checkout.SessionCreateParams {
  return {
    mode: "payment",
    // A saved customer pre-fills email and address; Checkout lets the buyer edit them.
    ...(customerId && { customer: customerId, customer_update: { shipping: "auto" as const } }),
    allowed_payment_method_types: ["card"],
    line_items: lines.map((line) => ({
      quantity: line.quantity,
      price_data: {
        currency: "eur",
        unit_amount: line.unitPriceCents,
        tax_behavior: "inclusive",
        product_data: { name: line.productName },
      },
    })),
    shipping_address_collection: { allowed_countries: [...EU_COUNTRIES] },
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: "Shipping within the EU",
          fixed_amount: { amount: shippingCents, currency: "eur" },
          tax_behavior: "inclusive",
        },
      },
    ],
    automatic_tax: { enabled: true },
    invoice_creation: { enabled: true },
    expires_at: Math.floor(Date.now() / 1000) + HOLD_SECONDS,
    client_reference_id: orderId,
    metadata: { orderId },
    success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/cart`,
  };
}
