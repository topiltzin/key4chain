import { asc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/action-form";
import { Card } from "@/components/card";
import { db } from "@/db/client";
import { withdrawals, type OrderItem, type Withdrawal } from "@/db/schema";
import { formatEuros } from "@/lib/money";
import { admin as text } from "./messages";
import { markReturned, refundWithdrawal } from "./refund-actions";

function Entry({ withdrawal, items }: { withdrawal: Withdrawal; items: OrderItem[] }) {
  const hidden = {
    name: "withdrawalId",
    label: "",
    type: "hidden" as const,
    value: withdrawal.id,
  };
  return (
    <Card className="flex flex-col gap-3">
      <p>{withdrawal.requestedAt.toISOString().slice(0, 10)}</p>
      <ul>
        {withdrawal.items.map((line) => (
          <li key={line.orderItemId}>
            {line.quantity} x {items.find((item) => item.id === line.orderItemId)?.productName}
          </li>
        ))}
      </ul>
      {withdrawal.reason && <p>{withdrawal.reason}</p>}
      {!withdrawal.acknowledgedAt && <p className="text-danger">{text.notAcknowledged}</p>}
      {withdrawal.returnedAt ? (
        <p>{text.returnRecorded}</p>
      ) : (
        <ActionForm
          action={markReturned}
          fields={[hidden, { name: "saleable", label: text.saleable, type: "checkbox" }]}
          submit={text.markReturned}
          variant="secondary"
        />
      )}
      {withdrawal.refundedAt ? (
        <p>
          {text.refundDone} {formatEuros(withdrawal.refundCents ?? 0)}
        </p>
      ) : (
        <ActionForm action={refundWithdrawal} fields={[hidden]} submit={text.refund} />
      )}
    </Card>
  );
}

export async function WithdrawalList({ orderId, items }: { orderId: string; items: OrderItem[] }) {
  const rows = await db()
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.orderId, orderId))
    .orderBy(asc(withdrawals.requestedAt));
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{text.withdrawals}</h2>
      {rows.map((row) => (
        <Entry key={row.id} withdrawal={row} items={items} />
      ))}
    </section>
  );
}
