import { redirect } from "next/navigation";
import { requireAdmin } from "@/features/admin/guard";

export default async function AdminHome() {
  await requireAdmin();
  redirect("/admin/orders");
}
