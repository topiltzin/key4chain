"use client";

import { ArrowRightIcon, CheckIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ClickSpark from "@/components/bits/click-spark";
import { Button } from "@/components/button";
import { cart as text } from "./messages";
import { MAX_QUANTITY } from "./schema";
import { addItem, useCart } from "./store";

const CONFIRM_MS = 1600;

// Both labels sit in one cell and cross-fade with a slight blur, so the button never jumps.
function Label({ shown, children }: { shown: boolean; children: React.ReactNode }) {
  return (
    <span
      aria-hidden={!shown}
      className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,filter] duration-200 ${shown ? "" : "opacity-0 blur-[2px]"}`}
    >
      {children}
    </span>
  );
}

export function AddToCart({
  productId,
  priceCents,
  stock,
}: {
  productId: string;
  priceCents: number;
  stock: number;
}) {
  const [added, setAdded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const inCart = useCart()?.find((item) => item.productId === productId)?.quantity ?? 0;

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (stock === 0) {
    return <Button disabled>{text.soldOut}</Button>;
  }

  const full = inCart >= Math.min(stock, MAX_QUANTITY);

  function add() {
    addItem(productId, priceCents, stock);
    setAdded(true);
    setConfirming(true);
  }

  return (
    <div className="flex flex-col gap-2">
      <ClickSpark sparkColor="#e9a23b" sparkRadius={44} sparkCount={10} disabled={full}>
        <Button onClick={add} disabled={full} className="w-full py-3 text-lg">
          <span className="grid">
            <Label shown={!confirming}>
              <ShoppingBagIcon size={22} aria-hidden="true" />
              {text.add}
            </Label>
            <Label shown={confirming}>
              <CheckIcon size={22} aria-hidden="true" />
              {text.confirmed}
            </Label>
          </span>
        </Button>
      </ClickSpark>
      <p aria-live="polite" className="text-sm">
        {added && (
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline"
          >
            {text.added}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        )}
        {!added && full && text.inCartMax}
      </p>
    </div>
  );
}
