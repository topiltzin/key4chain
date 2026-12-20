import { defineConfig } from "drizzle-kit";

// Used only to generate migrations; `scripts/migrate.ts` applies them.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
});
