import "server-only";

import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

import * as schema from "./schema";

/*
 * Database access for the whole app: Drizzle ORM over postgres.js.
 *
 * - Cloudflare Workers: a socket can't be reused across requests, so each request
 *   gets its own small client. Hyperdrive keeps the real connections to Neon pooled
 *   near the database, so a new client per request is cheap.
 * - Node (next dev, scripts, tests): one shared client from DATABASE_URL.
 *
 * `db` is a proxy that resolves the right client at call time, so modules can
 * import it at top level.
 */

export type Db = PostgresJsDatabase<typeof schema> & { $client: postgres.Sql };

const options = { prepare: false, connect_timeout: 10 } as const;

const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

declare global {
  var __nirdeshonaDb: Db | undefined;
}

function make(url: string, extra: postgres.Options<Record<string, postgres.PostgresType>>): Db {
  const client = postgres(url, { ...options, ...extra });
  return drizzle(client, { schema, casing: "snake_case" }) as Db;
}

function nodeDb(): Db {
  if (globalThis.__nirdeshonaDb) return globalThis.__nirdeshonaDb;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set — copy .env.example to .env.local");
  return (globalThis.__nirdeshonaDb = make(url, { max: 5, idle_timeout: 10 }));
}

const perRequest = new WeakMap<object, Db>();

function workersDb(): Db {
  const { env, ctx } = getCloudflareContext();
  const existing = perRequest.get(ctx as object);
  if (existing) return existing;
  const url = (env as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL;
  if (!url) throw new Error("No database: add the HYPERDRIVE binding (or DATABASE_URL) to the Worker");
  const db = make(url, { max: 5, idle_timeout: 2 });
  perRequest.set(ctx as object, db);
  return db;
}

export function getDb(): Db {
  return onWorkers ? workersDb() : nodeDb();
}

export const db: Db = new Proxy({} as Db, {
  get(_t, prop) {
    const real = getDb() as unknown as Record<PropertyKey, unknown>;
    const value = real[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
});

export { schema };
