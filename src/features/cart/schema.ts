import { z } from "zod";

// Limits how much stock one unpaid checkout can hold.
export const MAX_QUANTITY = 5;
export const MAX_UNITS = 15;
export const MAX_HOLDS_PER_CLIENT = 3;

export const cartItemSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  // The price the shopper saw, used only to detect a change.
  unitPriceCents: z.number().int().positive(),
});

export const cartSchema = z
  .array(cartItemSchema)
  .max(50)
  .refine((items) => new Set(items.map((item) => item.productId)).size === items.length);

export type CartItem = z.infer<typeof cartItemSchema>;
