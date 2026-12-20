import { describe, expect, test } from "vitest";
import { isOrderToken, orderToken } from "@/features/orders/token";
import { sign } from "@/lib/sign";

const orderId = "7c1c8e0e-0000-4000-8000-000000000001";

describe("order tokens", () => {
  test("opens only the order it was made for", () => {
    const other = "7c1c8e0e-0000-4000-8000-000000000002";

    expect(isOrderToken(orderId, orderToken(orderId))).toBe(true);
    expect(isOrderToken(other, orderToken(orderId))).toBe(false);
  });

  test("rejects a changed, empty or differently purposed token", () => {
    const token = orderToken(orderId);
    const changed = (token.startsWith("A") ? "B" : "A") + token.slice(1);

    expect(isOrderToken(orderId, changed)).toBe(false);
    expect(isOrderToken(orderId, "")).toBe(false);
    expect(isOrderToken(orderId, sign("hold", orderId))).toBe(false);
  });
});
