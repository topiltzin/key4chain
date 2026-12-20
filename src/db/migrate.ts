import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { createDb, isLocalDatabase } from "./client";

export async function migrateDatabase(url: string): Promise<void> {
  const migrate = (isLocalDatabase(url) ? migratePg : migrateNeon) as typeof migratePg;
  const { db, close } = createDb(url);
  try {
    await migrate(db as Parameters<typeof migratePg>[0], {
      migrationsFolder: "src/db/migrations",
    });
  } finally {
    await close();
  }
}
