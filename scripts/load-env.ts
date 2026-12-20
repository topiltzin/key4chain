import { existsSync } from "node:fs";

// Scripts run outside Next.js, so they load .env.local themselves.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}
