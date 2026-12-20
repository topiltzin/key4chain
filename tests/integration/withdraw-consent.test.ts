import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { db } from "@/db/client";
import { artisans, orderItems, products } from "@/db/schema";
import { withdrawConsent } from "@/features/admin/artisan-actions";
import { holdStock } from "@/features/checkout/hold-stock";
import { deleteObject, purgeCache } from "@/lib/r2";
import { cartOf, createProduct } from "./helpers";

vi.mock("@/lib/session", () => ({ currentUser: async () => ({ id: "a", role: "admin" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/r2", () => ({ deleteObject: vi.fn(), purgeCache: vi.fn() }));

process.env.R2_ACCOUNT_ID = "a";
process.env.R2_ACCESS_KEY_ID = "b";
process.env.R2_SECRET_ACCESS_KEY = "c";
process.env.R2_BUCKET = "d";
process.env.NEXT_PUBLIC_IMAGE_BASE_URL = "https://img.example";

async function soldProductWithStory() {
  const product = await createProduct(2);
  await db()
    .update(artisans)
    .set({ story: "My story", quote: "Words", photoKey: "artisans/x/1", photoAlt: "Portrait" })
    .where(eq(artisans.id, product.artisanId));
  const { orderId } = await holdStock(db(), cartOf(product), 690);
  return { product, orderId };
}

function withdraw(artisanId: string) {
  const form = new FormData();
  form.set("id", artisanId);
  form.set("confirm", "on");
  return withdrawConsent({}, form);
}

const artisanById = async (id: string) =>
  (await db().select().from(artisans).where(eq(artisans.id, id)))[0];

describe("withdrawing consent", () => {
  beforeEach(() => {
    vi.mocked(deleteObject).mockReset();
    vi.mocked(purgeCache).mockReset();
  });

  test("removes the story and photo, unpublishes products and keeps orders", async () => {
    const { product, orderId } = await soldProductWithStory();

    const result = await withdraw(product.artisanId);

    expect(result.ok).toBe(true);
    expect(await artisanById(product.artisanId)).toMatchObject({
      story: null,
      quote: null,
      photoKey: null,
      consentWithdrawnAt: expect.any(Date),
    });
    expect(deleteObject).toHaveBeenCalledWith("artisans/x/1-960.jpg");
    expect(purgeCache).toHaveBeenCalledWith(
      expect.arrayContaining(["https://img.example/artisans/x/1-480.jpg"]),
    );
    const [after] = await db().select().from(products).where(eq(products.id, product.id));
    expect(after.status).toBe("draft");
    const items = await db().select().from(orderItems).where(eq(orderItems.orderId, orderId));
    expect(items[0]).toMatchObject({ artisanName: "Maker" });
  });

  test("a failed photo deletion can be retried", async () => {
    const { product } = await soldProductWithStory();
    vi.mocked(deleteObject).mockRejectedValueOnce(new Error("R2 down"));

    expect((await withdraw(product.artisanId)).ok).toBeUndefined();
    expect((await artisanById(product.artisanId)).photoKey).toBe("artisans/x/1");

    expect((await withdraw(product.artisanId)).ok).toBe(true);
    expect((await artisanById(product.artisanId)).photoKey).toBeNull();
  });
});
