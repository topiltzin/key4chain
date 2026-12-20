import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/{unit,integration}/**/*.test.ts"],
    globalSetup: ["tests/setup/database.ts"],
    setupFiles: ["tests/setup/env.ts"],
    // Integration tests share one database.
    fileParallelism: false,
    // A remote test database adds a round trip to every query.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
