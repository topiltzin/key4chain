import { desc, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { RecordList } from "@/features/admin/record-list";
import { order as orderText } from "@/features/orders/messages";
import { formatEuros } from "@/lib/money";

export default async function AdminOrders() {
  await requireAdmin();
  const rows = await db()
    .select()
    .from(orders)
    .where(ne(orders.status, "expired"))
    .orderBy(desc(orders.createdAt))
    .limit(200);
  return (
    <RecordList
      title={text.orders}
      records={rows.map((row) => ({
        href: `/admin/orders/${row.id}`,
        name: `${row.number} ${row.email ?? ""}`,
        note: `${orderText.statuses[row.status]} ${formatEuros(row.totalCents)}`,
      }))}
    />
  );
}
