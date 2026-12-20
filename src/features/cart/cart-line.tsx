"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/button";
import { formatEuros } from "@/lib/money";
import { cart as text } from "./messages";
import type { CartSummary } from "./read-cart";
import { MAX_QUANTITY } from "./schema";
import { removeItem, setQuantity } from "./store";

export function CartLineItem({ line }: { line: CartSummary["lines"][number] }) {
  const choices = Math.min(line.stock, MAX_QUANTITY);
  return (
    <li className="flex gap-4 rounded-card border border-line bg-surface p-3">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-card bg-line">
        {line.imageKey && (
          <Image
            src={line.imageKey}
            alt={line.imageAlt}
            fill
            sizes="96px"
            className="object-cover"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <Link href={`/products/${line.slug}`} className="font-medium hover:text-primary">
          {line.name}
        </Link>
        <span className="text-sm text-muted">{line.artisanName}</span>
        <span>{formatEuros(line.unitPriceCents)}</span>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="text-sm">{text.quantity}</span>
            <select
              value={line.quantity}
              onChange={(event) => setQuantity(line.productId, Number(event.target.value))}
              className="min-h-11 rounded-card border border-line bg-surface px-3"
            >
              {Array.from({ length: choices }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {index + 1}
                </option>
              ))}
            </select>
          </label>
          <Button variant="secondary" onClick={() => removeItem(line.productId)}>
            {text.remove}
          </Button>
        </div>
      </div>
    </li>
  );
}
