import type { Metadata } from "next";
import { CartView } from "@/features/cart/cart-view";
import { cart as text } from "@/features/cart/messages";

export const metadata: Metadata = { title: text.title };

export default function CartPage() {
  return <CartView />;
}
