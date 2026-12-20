import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { holdStock } from "@/features/checkout/hold-stock";
import { releaseAbandonedHolds } from "@/features/checkout/stock";
import { releaseOwnHold } from "@/features/checkout/release-hold";
import { startCheckout } from "@/features/checkout/start-checkout";
import { cartOf, createProduct, fakeSessions, memoryCookie, stockOf } from "./helpers";

const shopper = (sessions = fakeSessions().sessions) => ({
  db: db(),
  sessions,
  cookie: memoryCookie(),
});

describe("stock holds", () => {
  test("only one of two concurrent buyers gets the last piece", async () => {
    const product = await createProduct(1);

    const results = await Promise.all([
      startCheckout(cartOf(product), shopper()),
      startCheckout(cartOf(product), shopper()),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({
      error: "sold_out",
      items: [product.name],
    });
    expect(await stockOf(product.id)).toBe(0);
  });

  test("one sold out item leaves the rest of the cart in stock", async () => {
    const available = await createProduct(3);
    const gone = await createProduct(0);

    const result = await startCheckout([...cartOf(available), ...cartOf(gone)], shopper());

    expect(result).toMatchObject({ ok: false, error: "sold_out" });
    expect(await stockOf(available.id)).toBe(3);
  });

  test("one network address cannot keep holding stock", async () => {
    const product = await createProduct(10);
    const clientHash = `client-${product.id}`;
    const scripted = () => startCheckout(cartOf(product), { ...shopper(), clientHash });

    const results = await Promise.all([scripted(), scripted(), scripted(), scripted()]);

    expect(results.filter((result) => result.ok)).toHaveLength(3);
    expect(results.find((result) => !result.ok)).toMatchObject({ error: "too_many" });
    expect(await stockOf(product.id)).toBe(7);
  });

  test("one order cannot hold more than the unit limit", async () => {
    const products = await Promise.all([1, 2, 3, 4].map(() => createProduct(5)));

    const result = await startCheckout(
      products.flatMap((product) => cartOf(product, 4)),
      shopper(),
    );

    expect(result).toMatchObject({ ok: false, error: "too_many" });
    expect(await stockOf(products[0].id)).toBe(5);
  });

  test("a hold with no payment session is released once it is old", async () => {
    const product = await createProduct(1);
    const { orderId } = await holdStock(db(), cartOf(product), 690);
    await db()
      .update(orders)
      .set({ createdAt: new Date(Date.now() - 41 * 60 * 1000) })
      .where(eq(orders.id, orderId));

    await releaseAbandonedHolds(db());

    expect(await stockOf(product.id)).toBe(1);
  });

  test("restores stock when the payment session cannot be created", async () => {
    const product = await createProduct(2);

    const result = await startCheckout(
      cartOf(product),
      shopper(fakeSessions({ failCreate: true }).sessions),
    );

    expect(result).toMatchObject({ ok: false, error: "unavailable" });
    expect(await stockOf(product.id)).toBe(2);
  });

  test("a changed price is reported without holding stock", async () => {
    const product = await createProduct(2, 1500);

    const result = await startCheckout(cartOf({ id: product.id, priceCents: 1400 }), shopper());

    expect(result).toMatchObject({ ok: false, error: "price_changed" });
    expect(await stockOf(product.id)).toBe(2);
  });

  test("a retry releases the shopper's own hold and restores stock once", async () => {
    const product = await createProduct(1);
    const buyer = shopper();

    await startCheckout(cartOf(product), buyer);
    const retry = await startCheckout(cartOf(product), buyer);

    expect(retry.ok).toBe(true);
    expect(await stockOf(product.id)).toBe(0);
    await releaseOwnHold(buyer);
    await releaseOwnHold(buyer);
    expect(await stockOf(product.id)).toBe(1);
  });

  test("a paid session is never released", async () => {
    const product = await createProduct(1);
    const stripe = fakeSessions();
    const buyer = shopper(stripe.sessions);
    const result = await startCheckout(cartOf(product), buyer);
    if (!result.ok) throw new Error("checkout failed");

    stripe.complete(result.data.url);
    await releaseOwnHold(buyer);

    expect(await stockOf(product.id)).toBe(0);
  });
});
