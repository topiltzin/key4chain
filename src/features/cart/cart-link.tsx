"use client";

import { ShoppingBagIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useCart } from "./store";

export function CartLink({ label }: { label: string }) {
  const count = useCart()?.reduce((total, item) => total + item.quantity, 0) ?? 0;
  return (
    <Link
      href="/cart"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 font-medium transition-[transform,border-color] duration-150 ease-out-strong hover:border-primary active:scale-[0.97]"
    >
      <ShoppingBagIcon size={20} aria-hidden="true" />
      {label}
      {count > 0 && (
        // The key restarts the pop each time the number changes.
        <span
          key={count}
          className="animate-pop rounded-full bg-primary px-2 text-sm text-on-primary"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
