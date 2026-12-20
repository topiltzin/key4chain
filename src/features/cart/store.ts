"use client";

import { useSyncExternalStore } from "react";
import { cartSchema, MAX_QUANTITY, type CartItem } from "./schema";

const KEY = "k4c-cart";
const CHANGED = "k4c-cart-changed";
const EMPTY: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;

function parse(raw: string | null): CartItem[] {
  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw ?? "[]"));
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    // Unreadable storage means an empty cart, not a broken page.
    return EMPTY;
  }
}

function read(): CartItem[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parse(raw);
  }
  return cachedItems;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** The cart, or null while the page is still being rendered on the server. */
export function useCart(): CartItem[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function replaceCart(items: CartItem[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGED));
}

export function addItem(productId: string, unitPriceCents: number, stock: number): void {
  const items = read();
  const current = items.find((item) => item.productId === productId);
  const quantity = Math.min((current?.quantity ?? 0) + 1, stock, MAX_QUANTITY);
  const others = items.filter((item) => item.productId !== productId);
  replaceCart([...others, { productId, unitPriceCents, quantity }]);
}

export function setQuantity(productId: string, quantity: number): void {
  replaceCart(read().map((item) => (item.productId === productId ? { ...item, quantity } : item)));
}

export function removeItem(productId: string): void {
  replaceCart(read().filter((item) => item.productId !== productId));
}
