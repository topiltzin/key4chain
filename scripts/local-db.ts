import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

// A local Postgres for development without a Neon account. Stop it with Ctrl+C.
const directory = ".pg-dev";
const port = 54329;
const postgres = new EmbeddedPostgres({
  databaseDir: directory,
  port,
  user: "postgres",
  password: "postgres",
  persistent: true,
});

const isNew = !existsSync(directory);
if (isNew) await postgres.initialise();
await postgres.start();
if (isNew) await postgres.createDatabase("key4chain");
process.stdout.write(`DATABASE_URL=postgresql://postgres:postgres@localhost:${port}/key4chain\n`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => void postgres.stop().then(() => process.exit(0)));
}
