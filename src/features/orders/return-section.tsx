import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { withdrawals, type Order, type OrderItem } from "@/db/schema";
import { withdrawal as text } from "./messages";
import { quantitiesLeft, withinWindow } from "./withdrawal";
import { WithdrawalForm } from "./withdrawal-form";

export async function ReturnSection({
  order,
  items,
  token,
}: {
  order: Order;
  items: OrderItem[];
  token?: string;
}) {
  if (!withinWindow(order)) return null;
  const earlier = await db().select().from(withdrawals).where(eq(withdrawals.orderId, order.id));
  const left = quantitiesLeft(items, earlier);
  const returnable = items
    .map((item) => ({ id: item.id, name: item.productName, left: left.get(item.id) ?? 0 }))
    .filter((item) => item.left > 0);
  if (returnable.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 border-t border-line pt-4">
      <h2 className="text-xl font-semibold">{text.title}</h2>
      {/* The key clears the form once the returnable quantities change. */}
      <WithdrawalForm
        key={JSON.stringify(returnable)}
        orderId={order.id}
        token={token}
        items={returnable}
      />
    </section>
  );
}
