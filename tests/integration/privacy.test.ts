import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, test, vi } from "vitest";
import { db } from "@/db/client";
import { orders, user, withdrawals } from "@/db/schema";
import type { Customers } from "@/features/accounts/stripe-customers";
import { eraseBuyer, exportBuyerData } from "@/features/admin/privacy";

async function buyer() {
  const email = `${randomUUID()}@example.com`;
  const id = randomUUID();
  await db().insert(user).values({ id, name: "Buyer", email });
  const order = async (status: "paid" | "refunded" | "expired") => {
    const [row] = await db()
      .insert(orders)
      .values({
        number: randomUUID(),
        email,
        userId: id,
        status,
        subtotalCents: 100,
        shippingCents: 0,
        totalCents: 100,
      })
      .returning();
    return row;
  };
  return {
    email,
    id,
    open: await order("paid"),
    closed: await order("refunded"),
    unpaid: await order("expired"),
  };
}

const orderById = async (id: string) =>
  (await db().select().from(orders).where(eq(orders.id, id)))[0];

const customers = {
  list: vi.fn(async () => ({ data: [{ id: "cus_1" }] })),
  del: vi.fn(),
};
const stripe = customers as unknown as Customers;

describe("buyer data requests", () => {
  test("an export holds only that buyer's data", async () => {
    const one = await buyer();
    await buyer();

    const data = await exportBuyerData(db(), stripe, one.email.toUpperCase());

    expect(data.account?.id).toBe(one.id);
    expect(data.orders.map((order) => order.id).sort()).toEqual(
      [one.open.id, one.closed.id, one.unpaid.id].sort(),
    );
  });

  test("erasure keeps legally required orders and touches no other buyer", async () => {
    const one = await buyer();
    const other = await buyer();
    await db()
      .insert(withdrawals)
      .values({ orderId: one.closed.id, items: [], reason: "private words" });

    await eraseBuyer(db(), stripe, one.email);

    expect(customers.del).toHaveBeenCalledWith("cus_1");
    expect(await db().select().from(user).where(eq(user.id, one.id))).toHaveLength(0);
    expect(await orderById(one.open.id)).toMatchObject({ userId: null, email: one.email });
    expect(await orderById(one.closed.id)).toMatchObject({
      email: null,
      totalCents: 100,
    });
    expect(await orderById(one.unpaid.id)).toBeUndefined();
    const [kept] = await db()
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.orderId, one.closed.id));
    expect(kept.reason).toBeNull();
    expect(await orderById(other.unpaid.id)).toMatchObject({ email: other.email });
  });
});
