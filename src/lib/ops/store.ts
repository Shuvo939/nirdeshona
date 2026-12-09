import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/*
 * Operations state that must never wake the database (autopilot settings, its log, the cached
 * live-exam schedule). On Workers it lives in the OpsStore Durable Object (cf-worker-entry.mjs);
 * under `next start` / tests an in-memory stand-in is used.
 */

type Stub = {
  get<T>(key: string): Promise<T | null>;
  put(key: string, value: unknown): Promise<boolean>;
  putIfAbsent<T>(key: string, value: T): Promise<T>;
  append(kind: string, value: unknown): Promise<boolean>;
  recent<T>(kind: string, limit: number): Promise<(T & { id: number; at: string })[]>;
};

type Namespace = { idFromName(name: string): unknown; get(id: unknown): Stub };

// On globalThis: route handlers and pages are separate bundles that would each get their own copy.
type Memory = { kv: Map<string, unknown>; log: { id: number; at: string; kind: string; value: unknown }[] };
const g = globalThis as unknown as { __ndOps?: Memory };
const memory: Memory = (g.__ndOps ??= { kv: new Map(), log: [] });
const fallback: Stub = {
  async get<T>(key: string) {
    return (memory.kv.get(key) as T) ?? null;
  },
  async put(key, value) {
    memory.kv.set(key, JSON.parse(JSON.stringify(value)));
    return true;
  },
  async putIfAbsent<T>(key: string, value: T) {
    if (!memory.kv.has(key)) memory.kv.set(key, JSON.parse(JSON.stringify(value)));
    return memory.kv.get(key) as T;
  },
  async append(kind, value) {
    memory.log.push({ id: memory.log.length + 1, at: new Date().toISOString(), kind, value });
    return true;
  },
  async recent<T>(kind: string, limit: number) {
    return memory.log
      .filter((l) => l.kind === kind)
      .slice(-limit)
      .reverse()
      .map((l) => ({ id: l.id, at: l.at, ...(l.value as T) }));
  },
};

export function opsStore(): Stub {
  try {
    const ns = (getCloudflareContext().env as unknown as { OPS_STORE?: Namespace }).OPS_STORE;
    if (ns) return ns.get(ns.idFromName("main"));
  } catch {
    /* not on Workers */
  }
  return fallback;
}
