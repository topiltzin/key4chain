import { existsSync, readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { parseEnv } from "node:util";
import EmbeddedPostgres from "embedded-postgres";
import type { TestProject } from "vitest/node";
import { migrateDatabase } from "../../src/db/migrate";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

const directory = ".pg-test";
const port = 54330;

// Reads only this one value from .env.local, so tests never see real service keys.
function testDatabaseUrl(): string | undefined {
  if (process.env.TEST_DATABASE_URL !== undefined) return process.env.TEST_DATABASE_URL;
  if (!existsSync(".env.local")) return undefined;
  return parseEnv(readFileSync(".env.local", "utf8")).TEST_DATABASE_URL;
}

// Uses TEST_DATABASE_URL when set, otherwise a throwaway local Postgres.
export default async function setup(project: TestProject) {
  const external = testDatabaseUrl();
  if (external) {
    await migrateDatabase(external);
    project.provide("databaseUrl", external);
    return;
  }

  await rm(directory, { recursive: true, force: true });
  const postgres = new EmbeddedPostgres({
    databaseDir: directory,
    port,
    user: "postgres",
    password: "postgres",
    persistent: false,
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase("test");
  const url = `postgresql://postgres:postgres@localhost:${port}/test`;
  await migrateDatabase(url);
  project.provide("databaseUrl", url);

  return async () => {
    await postgres.stop();
  };
}
