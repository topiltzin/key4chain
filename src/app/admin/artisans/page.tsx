import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { artisans } from "@/db/schema";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";
import { RecordList } from "@/features/admin/record-list";

export default async function AdminArtisans() {
  await requireAdmin();
  const rows = await db().select().from(artisans).orderBy(asc(artisans.name));
  return (
    <RecordList
      title={text.artisans}
      create={{ href: "/admin/artisans/new", label: text.newArtisan }}
      records={rows.map((row) => ({
        href: `/admin/artisans/${row.id}`,
        name: row.name,
        note: row.town,
      }))}
    />
  );
}
