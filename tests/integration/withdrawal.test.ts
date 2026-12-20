import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { db } from "@/db/client";
import { orderItems, orders, withdrawals } from "@/db/schema";
import { recordReturn, refund } from "@/features/admin/refunds";
import { holdStock } from "@/features/checkout/hold-stock";
import { requestWithdrawal } from "@/features/orders/withdrawal";
import { submitWithdrawal } from "@/features/orders/withdrawal-actions";
import { orderToken } from "@/features/orders/token";
import { sendEmail } from "@/lib/email";
import { cartOf, createProduct, stockOf } from "./helpers";

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));
vi.mock("@/lib/session", () => ({ currentUser: async () => null }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const DAY_MS = 24 * 60 * 60 * 1000;

// A paid order of two pieces at €14 with €6.90 shipping.
async function paidOrder(deliveredDaysAgo?: number) {
  const product = await createProduct(5);
  const { orderId } = await holdStock(db(), cartOf(product, 2), 690);
  await db()
    .update(orders)
    .set({
      status: "paid",
      email: "buyer@example.com",
      stripePaymentId: "pi_1",
      deliveredAt:
        deliveredDaysAgo === undefined ? null : new Date(Date.now() - deliveredDaysAgo * DAY_MS),
    })
    .where(eq(orders.id, orderId));
  const [item] = await db().select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { product, orderId, one: [{ orderItemId: item.id, quantity: 1 }] };
}

const orderById = async (id: string) =>
  (await db().select().from(orders).where(eq(orders.id, id)))[0];
const withdrawalsOf = (orderId: string) =>
  db().select().from(withdrawals).where(eq(withdrawals.orderId, orderId));
// Keeps what it created, as Stripe does, so a retry can find it.
function stripeRefunds() {
  const made: { id: string; amount: number; status: string; metadata: object }[] = [];
  return {
    create: vi.fn(async (params: { amount: number; metadata: object }) => {
      const created = { id: `re_${randomUUID()}`, status: "succeeded", ...params };
      made.push(created);
      return created;
    }),
    list: vi.fn(async () => ({ data: made })),
  };
}
type Refunds = Parameters<typeof refund>[1];

describe("withdrawal", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockReset();
  });

  test.each([
    ["while the delivery date is unknown", undefined, true],
    ["13 days after delivery", 13, true],
    ["15 days after delivery", 15, false],
  ])("is decided correctly %s", async (_, days, allowed) => {
    const { orderId, one } = await paidOrder(days);

    const result = await requestWithdrawal(db(), orderId, { items: one });

    expect(result.ok).toBe(allowed);
    expect(sendEmail).toHaveBeenCalledTimes(allowed ? 1 : 0);
  });

  test("needs the order's own token when not signed in", async () => {
    const { orderId, one } = await paidOrder();
    const other = await paidOrder();
    const request = { orderId, items: one, confirmed: true };

    const wrong = await submitWithdrawal({ ...request, token: orderToken(other.orderId) });
    const none = await submitWithdrawal(request);

    expect([wrong.ok, none.ok]).toEqual([false, false]);
    expect((await submitWithdrawal({ ...request, token: orderToken(orderId) })).ok).toBe(true);
  });

  test("never accepts the same quantity twice, even concurrently", async () => {
    const { orderId, one } = await paidOrder();
    await requestWithdrawal(db(), orderId, { items: one });

    const results = await Promise.all([
      requestWithdrawal(db(), orderId, { items: one }),
      requestWithdrawal(db(), orderId, { items: one }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
  });

  test("returns stock only for saleable pieces, once", async () => {
    const { product, orderId, one } = await paidOrder();
    await requestWithdrawal(db(), orderId, { items: one });
    await requestWithdrawal(db(), orderId, { items: one });
    const [first, second] = await withdrawalsOf(orderId);

    await recordReturn(db(), first.id, true);
    await recordReturn(db(), first.id, true);
    await recordReturn(db(), second.id, false);

    expect(await stockOf(product.id)).toBe(4);
  });

  test("a refund that could not be saved is recorded, not repeated", async () => {
    const { orderId, one } = await paidOrder();
    const api = stripeRefunds();
    await requestWithdrawal(db(), orderId, { items: one });
    const [first] = await withdrawalsOf(orderId);
    await api.create({ amount: 1400, metadata: { withdrawalId: first.id } });
    api.create.mockClear();

    expect(await refund(db(), api as unknown as Refunds, first.id)).toBe(true);
    expect(api.create).not.toHaveBeenCalled();
  });

  test("refunds the items once; the last one also refunds shipping", async () => {
    const { orderId, one } = await paidOrder();
    const api = stripeRefunds();
    const refunds = api as unknown as Refunds;
    await requestWithdrawal(db(), orderId, { items: one });
    const [first] = await withdrawalsOf(orderId);

    expect(await refund(db(), refunds, first.id)).toBe(true);
    expect(await refund(db(), refunds, first.id)).toBe(false);
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.create).toHaveBeenLastCalledWith(
      { payment_intent: "pi_1", amount: 1400, metadata: { withdrawalId: first.id } },
      { idempotencyKey: `refund/${first.id}` },
    );
    expect((await orderById(orderId)).status).toBe("paid");

    await requestWithdrawal(db(), orderId, { items: one });
    const second = (await withdrawalsOf(orderId)).find((row) => !row.refundedAt)!;
    await refund(db(), refunds, second.id);

    expect(api.create).toHaveBeenLastCalledWith(
      { payment_intent: "pi_1", amount: 2090, metadata: { withdrawalId: second.id } },
      { idempotencyKey: `refund/${second.id}` },
    );
    expect((await orderById(orderId)).status).toBe("refunded");
  });
});
