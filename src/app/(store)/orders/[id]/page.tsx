import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { db } from "@/db/client";
import { mayAccessOrder } from "@/features/orders/access";
import { order as text } from "@/features/orders/messages";
import { OrderSummary } from "@/features/orders/order-summary";
import { getOrder } from "@/features/orders/queries";
import { ReturnSection } from "@/features/orders/return-section";

// The address holds a private token, so it must not be indexed or passed on to other sites.
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const { token } = await searchParams;
  const found = await getOrder(db(), id);
  if (!found || !(await mayAccessOrder(found.order, token))) notFound();
  const { order, items } = found;

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-semibold">{text.title(order.number)}</h1>
      <p className="text-accent">{text.statuses[order.status]}</p>
      {order.trackingReference && (
        <p>
          {text.tracking}: {order.trackingReference}
        </p>
      )}
      <OrderSummary order={order} items={items} />
      {order.invoiceUrl && (
        <ButtonLink href={order.invoiceUrl} variant="secondary">
          {text.invoice}
        </ButtonLink>
      )}
      <ReturnSection
        order={order}
        items={items}
        token={typeof token === "string" ? token : undefined}
      />
    </article>
  );
}
