import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-serverless";
import { drizzle as pgDrizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool as PgPool } from "pg";
import { env } from "../lib/env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function isLocalDatabase(url: string): boolean {
  return ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
}

// Neon's WebSocket driver in the cloud; plain Postgres for local development and tests.
export function createDb(url: string): { db: Db; close: () => Promise<void> } {
  if (isLocalDatabase(url)) {
    const pool = new PgPool({ connectionString: url });
    return { db: pgDrizzle(pool, { schema }), close: () => pool.end() };
  }
  const pool = new NeonPool({ connectionString: url });
  return { db: neonDrizzle(pool, { schema }), close: () => pool.end() };
}

let shared: Db | undefined;

export function db(): Db {
  shared ??= createDb(env("database").DATABASE_URL).db;
  return shared;
}
