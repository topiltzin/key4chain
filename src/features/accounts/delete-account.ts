import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { orders, user } from "@/db/schema";

// Order records are kept for legal reasons, but no longer point to the person's account.
export async function deleteUserData(db: Db, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(orders).set({ userId: null }).where(eq(orders.userId, userId));
    // Sessions, credentials and addresses are removed with the user.
    await tx.delete(user).where(eq(user.id, userId));
  });
}
