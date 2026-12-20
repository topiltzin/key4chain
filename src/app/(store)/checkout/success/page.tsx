import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { success as text } from "@/features/orders/messages";
import { PaymentWatcher } from "@/features/orders/payment-watcher";

export const metadata: Metadata = { title: text.title, robots: { index: false } };

export default async function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  const { session_id: sessionId } = await searchParams;
  if (typeof sessionId !== "string") notFound();
  const [order] = await db()
    .select({ number: orders.number, status: orders.status })
    .from(orders)
    .where(eq(orders.stripeSessionId, sessionId));
  if (!order || order.status === "expired") notFound();

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <p>
        {text.orderNumber}: <strong>{order.number}</strong>
      </p>
      <PaymentWatcher paid={order.status !== "pending"} />
      <ButtonLink href="/shop">{text.toShop}</ButtonLink>
    </div>
  );
}
