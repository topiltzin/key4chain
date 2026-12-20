import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { products } from "@/db/schema";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { RecordList } from "@/features/admin/record-list";
import { formatEuros } from "@/lib/money";

export default async function AdminProducts() {
  await requireAdmin();
  const rows = await db().select().from(products).orderBy(desc(products.createdAt));
  return (
    <RecordList
      title={text.products}
      create={{ href: "/admin/products/new", label: text.newProduct }}
      records={rows.map((row) => ({
        href: `/admin/products/${row.id}`,
        name: row.name,
        note: `${row.status}, ${formatEuros(row.priceCents)}, stock ${row.stock}`,
      }))}
    />
  );
}
