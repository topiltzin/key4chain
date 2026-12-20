import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { artisans, products } from "@/db/schema";
import type { HoldCookie } from "@/features/checkout/hold-cookie";
import type { Sessions } from "@/features/checkout/release-hold";

export async function createProduct(stock: number, priceCents = 1400) {
  const unique = randomUUID();
  const [artisan] = await db()
    .insert(artisans)
    .values({
      slug: unique,
      name: "Maker",
      town: "Puebla",
      craft: "Clay",
      consentGivenAt: new Date(),
    })
    .returning();
  const [product] = await db()
    .insert(products)
    .values({
      slug: unique,
      name: `Piece ${unique.slice(0, 8)}`,
      category: "keychain",
      label: "talavera_inspired",
      priceCents,
      stock,
      status: "published",
      artisanId: artisan.id,
    })
    .returning();
  return product;
}

export async function stockOf(productId: string): Promise<number> {
  const [row] = await db().select().from(products).where(eq(products.id, productId));
  return row.stock;
}

export const cartOf = (product: { id: string; priceCents: number }, quantity = 1) => [
  { productId: product.id, quantity, unitPriceCents: product.priceCents },
];

export function memoryCookie(): HoldCookie {
  let held: string | null = null;
  return {
    read: async () => held,
    write: async (orderId) => {
      held = orderId;
    },
    clear: async () => {
      held = null;
    },
  };
}

// Stands in for Stripe's Checkout Sessions API: only an open session can be expired.
export function fakeSessions({ failCreate = false } = {}) {
  const status = new Map<string, "open" | "complete" | "expired">();
  const api = {
    create: async () => {
      if (failCreate) throw new Error("Stripe is down");
      const id = `cs_${randomUUID()}`;
      status.set(id, "open");
      return { id, url: `https://checkout.example/${id}` };
    },
    expire: async (id: string) => {
      if (status.get(id) !== "open") throw new Error("Session is not open");
      status.set(id, "expired");
    },
    retrieve: async (id: string) => ({ id, status: status.get(id) }),
  };
  return {
    sessions: api as unknown as Sessions,
    complete: (url: string) => status.set(url.split("/").at(-1)!, "complete"),
  };
}
