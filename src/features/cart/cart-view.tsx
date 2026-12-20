"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { formatEuros } from "@/lib/money";
import { beginCheckout, readCart } from "./actions";
import { CartLineItem } from "./cart-line";
import { cart as text } from "./messages";
import type { CartSummary } from "./read-cart";
import { replaceCart, useCart } from "./store";

function noticesFor(summary: CartSummary): string[] {
  const perLine = summary.lines.flatMap((line) => [
    ...(line.priceChanged ? [text.priceChanged(line.name)] : []),
    ...(line.quantityReduced ? [text.quantityReduced(line.name)] : []),
  ]);
  return summary.removed > 0 ? [text.removed, ...perLine] : perLine;
}

// Reads the server's prices and stock, and writes any change back to the browser's cart.
function useServerCart() {
  const items = useCart();
  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    if (!items) return;
    let current = true;
    readCart(items)
      .catch(() => null)
      .then((result) => {
        if (!current) return;
        setFailed(!result);
        if (!result) return;
        setSummary(result);
        const found = noticesFor(result);
        if (found.length === 0) return;
        setNotices(found);
        replaceCart(
          result.lines.map(({ productId, quantity, unitPriceCents }) => ({
            productId,
            quantity,
            unitPriceCents,
          })),
        );
      });
    return () => {
      current = false;
    };
  }, [items, attempt]);

  return { items, summary, notices, failed, reload };
}

function Totals({ summary }: { summary: CartSummary }) {
  return (
    <dl className="flex flex-col gap-1">
      <div className="flex justify-between">
        <dt>{text.subtotal}</dt>
        <dd>{formatEuros(summary.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>{text.shipping}</dt>
        <dd>{formatEuros(summary.shippingCents)}</dd>
      </div>
      <div className="flex justify-between text-xl font-semibold">
        <dt>{text.total}</dt>
        <dd>{formatEuros(summary.totalCents)}</dd>
      </div>
    </dl>
  );
}

function PayButton({ summary, onProblem }: { summary: CartSummary; onProblem: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function pay() {
    setBusy(true);
    setError(undefined);
    const result = await beginCheckout(
      summary.lines.map(({ productId, quantity, unitPriceCents }) => ({
        productId,
        quantity,
        unitPriceCents,
      })),
    ).catch(() => ({ ok: false as const, error: "unavailable" as const, items: [] }));
    if (result.ok) {
      window.location.assign(result.data.url);
      return;
    }
    setError(text.errors[result.error](result.items ?? []));
    setBusy(false);
    if (result.error === "sold_out" || result.error === "price_changed") onProblem();
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button onClick={pay} disabled={busy}>
        {busy ? text.starting : text.checkout}
      </Button>
    </div>
  );
}

export function CartView() {
  const { items, summary, notices, failed, reload } = useServerCart();

  if (failed) {
    return (
      <EmptyState title={text.title} message={text.failed}>
        <Button onClick={reload}>{text.retry}</Button>
      </EmptyState>
    );
  }
  if (!items || !summary) return <p role="status">{text.loading}</p>;
  if (summary.lines.length === 0) {
    return (
      <EmptyState title={text.emptyTitle} message={notices[0] ?? text.emptyMessage}>
        <ButtonLink href="/shop">{text.toShop}</ButtonLink>
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-4xl font-semibold md:text-5xl">{text.title}</h1>
      <div aria-live="polite" className="text-accent">
        {notices.map((notice) => (
          <p key={notice}>{notice}</p>
        ))}
      </div>
      <div className="grid items-start gap-6 md:grid-cols-[3fr_2fr]">
        <ul className="flex flex-col gap-3">
          {summary.lines.map((line) => (
            <CartLineItem key={line.productId} line={line} />
          ))}
        </ul>
        <section
          aria-label={text.summary}
          className="flex flex-col gap-4 rounded-card bg-tint p-5 md:sticky md:top-24"
        >
          <Totals summary={summary} />
          <PayButton summary={summary} onProblem={reload} />
        </section>
      </div>
    </div>
  );
}
