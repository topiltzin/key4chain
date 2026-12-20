import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AdminLayout from "@/app/admin/layout";
import { db } from "@/db/client";
import { productImages } from "@/db/schema";
import { saveArtisan, withdrawConsent } from "@/features/admin/artisan-actions";
import {
  confirmImageUpload,
  deleteImage,
  requestImageUpload,
} from "@/features/admin/image-actions";
import { markDelivered, markShipped } from "@/features/admin/order-actions";
import { archiveProduct, publishProduct, saveProduct } from "@/features/admin/product-actions";
import { eraseBuyerData, exportData } from "@/features/admin/privacy-actions";
import { markReturned, refundWithdrawal } from "@/features/admin/refund-actions";
import { deleteObject, headObject, presignPut } from "@/lib/r2";
import { currentUser } from "@/lib/session";
import { createProduct } from "./helpers";

vi.mock("@/lib/session", () => ({ currentUser: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/r2", () => ({
  presignPut: vi.fn(async (name: string) => `https://upload.example/${name}`),
  headObject: vi.fn(),
  deleteObject: vi.fn(),
  purgeCache: vi.fn(),
}));

function signedInAs(role: "admin" | "customer" | null) {
  vi.mocked(currentUser).mockResolvedValue(
    role && ({ id: "u1", role } as Awaited<ReturnType<typeof currentUser>>),
  );
}

const empty = new FormData();
const operations: [string, () => Promise<unknown>][] = [
  ["saveArtisan", () => saveArtisan({}, empty)],
  ["withdrawConsent", () => withdrawConsent({}, empty)],
  ["saveProduct", () => saveProduct({}, empty)],
  ["publishProduct", () => publishProduct({}, empty)],
  ["archiveProduct", () => archiveProduct({}, empty)],
  ["requestImageUpload", () => requestImageUpload({})],
  ["confirmImageUpload", () => confirmImageUpload({})],
  ["deleteImage", () => deleteImage("x")],
  ["markShipped", () => markShipped({}, empty)],
  ["markDelivered", () => markDelivered({}, empty)],
  ["markReturned", () => markReturned({}, empty)],
  ["refundWithdrawal", () => refundWithdrawal({}, empty)],
  ["exportData", () => exportData({}, empty)],
  ["eraseBuyerData", () => eraseBuyerData({}, empty)],
  ["the admin pages", () => AdminLayout({ children: null, params: Promise.resolve({}) })],
];

describe.each(["customer", null] as const)("a %s", (role) => {
  beforeEach(() => signedInAs(role));

  test.each(operations)("cannot use %s", async (_, run) => {
    await expect(run()).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    expect(presignPut).not.toHaveBeenCalled();
  });
});

describe("image uploads by an admin", () => {
  beforeEach(() => {
    signedInAs("admin");
    vi.mocked(headObject).mockReset();
    vi.mocked(deleteObject).mockReset();
  });

  async function confirm(head: { type: string; size: number }) {
    const product = await createProduct(1);
    const key = `products/${product.id}/${randomUUID()}`;
    vi.mocked(headObject).mockResolvedValue(head);
    const result = await confirmImageUpload({
      owner: { type: "product", id: product.id },
      key,
      altText: "A keychain",
    });
    const images = await db()
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.id));
    return { result, images };
  }

  test.each([
    ["larger than 2 MB", { type: "image/jpeg", size: 2 * 1024 * 1024 + 1 }],
    ["not a JPEG", { type: "text/html", size: 100 }],
  ])("rejects and deletes a file %s", async (_, head) => {
    const { result, images } = await confirm(head);

    expect(result.ok).toBe(false);
    expect(images).toHaveLength(0);
    expect(deleteObject).toHaveBeenCalledTimes(3);
  });

  test("saves a valid photo", async () => {
    const { result, images } = await confirm({ type: "image/jpeg", size: 1000 });

    expect(result.ok).toBe(true);
    expect(images).toHaveLength(1);
  });
});
