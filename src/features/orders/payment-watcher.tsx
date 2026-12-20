"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { replaceCart } from "@/features/cart/store";
import { success as text } from "./messages";

const INTERVAL_MS = 3000;
const MAX_CHECKS = 20;

// Payment is confirmed by the webhook, so the page checks again until it arrives.
export function PaymentWatcher({ paid }: { paid: boolean }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);

  useEffect(() => {
    if (paid) {
      replaceCart([]);
      return;
    }
    if (checks >= MAX_CHECKS) return;
    const timer = setTimeout(() => {
      router.refresh();
      setChecks((value) => value + 1);
    }, INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [paid, checks, router]);

  if (paid) return <p role="status">{text.paid}</p>;
  return <p role="status">{checks >= MAX_CHECKS ? text.slow : text.waiting}</p>;
}
