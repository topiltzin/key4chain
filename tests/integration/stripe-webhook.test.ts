import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { POST } from "@/app/api/stripe/webhook/route";
import { holdStock } from "@/features/checkout/hold-stock";
import { sendEmail } from "@/lib/email";
import { cartOf, createProduct, stockOf } from "./helpers";

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));

const signer = new Stripe("sk_test_fake");

async function pendingOrder() {
  const product = await createProduct(1);
  const { orderId } = await holdStock(db(), cartOf(product), 690);
  const sessionId = `cs_${randomUUID()}`;
  await db().update(orders).set({ stripeSessionId: sessionId }).where(eq(orders.id, orderId));
  return { product, orderId, sessionId };
}

function deliver(type: string, sessionId: string, secret = "whsec_test_secret") {
  const session = {
    id: sessionId,
    payment_status: "paid",
    customer_details: { email: "Buyer@Example.com" },
    collected_information: {
      shipping_details: {
        name: "Buyer",
        address: {
          line1: "Street 1",
          line2: null,
          city: "Lyon",
          postal_code: "69001",
          country: "FR",
        },
      },
    },
    amount_subtotal: 1400,
    amount_total: 2090,
    total_details: { amount_shipping: 690, amount_tax: 348 },
    payment_intent: "pi_1",
    invoice: null,
    metadata: {},
  };
  const payload = JSON.stringify({ id: "evt_1", type, data: { object: session } });
  const signature = signer.webhooks.generateTestHeaderString({ payload, secret });
  return POST(
    new Request("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: payload,
      headers: { "stripe-signature": signature },
    }),
  );
}

const orderById = async (id: string) =>
  (await db().select().from(orders).where(eq(orders.id, id)))[0];

describe("Stripe webhook", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockReset();
  });

  test("rejects a bad signature and changes nothing", async () => {
    const { orderId, sessionId } = await pendingOrder();

    const response = await deliver("checkout.session.completed", sessionId, "whsec_wrong");

    expect(response.status).toBe(400);
    expect((await orderById(orderId)).status).toBe("pending");
  });

  test("a repeated completed event gives one paid order and one email", async () => {
    const { orderId, sessionId } = await pendingOrder();

    await deliver("checkout.session.completed", sessionId);
    const repeat = await deliver("checkout.session.completed", sessionId);

    expect(repeat.status).toBe(200);
    expect(await orderById(orderId)).toMatchObject({
      status: "paid",
      email: "buyer@example.com",
      totalCents: 2090,
      vatCents: 348,
    });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  test("an expired session restores stock once", async () => {
    const { product, sessionId } = await pendingOrder();

    await deliver("checkout.session.expired", sessionId);
    await deliver("checkout.session.expired", sessionId);

    expect(await stockOf(product.id)).toBe(1);
  });

  test("an email failure returns 500 and the retry sends it", async () => {
    const { orderId, sessionId } = await pendingOrder();
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error("mail down"));

    const first = await deliver("checkout.session.completed", sessionId);
    expect(first.status).toBe(500);
    expect((await orderById(orderId)).confirmationSentAt).toBeNull();

    const retry = await deliver("checkout.session.completed", sessionId);
    expect(retry.status).toBe(200);
    expect((await orderById(orderId)).confirmationSentAt).not.toBeNull();
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });
});
