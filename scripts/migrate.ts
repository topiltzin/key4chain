import "./load-env";
import { migrateDatabase } from "../src/db/migrate";
import { env } from "../src/lib/env";

await migrateDatabase(env("database").DATABASE_URL);
process.stdout.write("Migrations applied.\n");
