import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";

// Everyone else gets "not found", which reveals nothing about what exists.
export async function requireAdmin() {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  return user;
}
