import "./load-env";
import { and, eq } from "drizzle-orm";
import { createDb } from "../src/db/client";
import { user } from "../src/db/schema";
import { env } from "../src/lib/env";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  process.stderr.write("Usage: npx tsx scripts/make-admin.ts <email>\n");
  process.exit(1);
}

const { db, close } = createDb(env("database").DATABASE_URL);
try {
  // Only a verified address, so nobody can claim the role by registering someone else's email.
  const updated = await db
    .update(user)
    .set({ role: "admin" })
    .where(and(eq(user.email, email), eq(user.emailVerified, true)))
    .returning({ id: user.id });
  if (updated.length === 0) {
    process.stderr.write("No verified account with that email. Sign up and verify it first.\n");
    process.exitCode = 1;
  } else {
    process.stdout.write("Admin role granted.\n");
  }
} finally {
  await close();
}
