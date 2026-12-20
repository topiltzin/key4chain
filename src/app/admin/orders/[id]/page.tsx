import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { ActionForm } from "@/components/action-form";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { markDelivered, markShipped } from "@/features/admin/order-actions";
import { WithdrawalList } from "@/features/admin/withdrawal-list";
import { order as orderText } from "@/features/orders/messages";
import { OrderSummary } from "@/features/orders/order-summary";
import { getOrder } from "@/features/orders/queries";

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const found = await getOrder(db(), (await params).id);
  if (!found) notFound();
  const { order, items } = found;
  const hidden = { name: "id", label: "", type: "hidden" as const, value: order.id };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{orderText.title(order.number)}</h1>
      <p>{orderText.statuses[order.status]}</p>
      <p>
        {text.buyer}: {order.email}
      </p>
      <OrderSummary order={order} items={items} />
      <WithdrawalList orderId={order.id} items={items} />
      {!order.shippedAt && ["paid", "withdrawal_requested"].includes(order.status) && (
        <ActionForm
          action={markShipped}
          fields={[hidden, { name: "tracking", label: text.tracking }]}
          submit={text.markShipped}
        />
      )}
      {order.shippedAt && !order.deliveredAt && (
        <ActionForm action={markDelivered} fields={[hidden]} submit={text.markDelivered} />
      )}
    </div>
  );
}
