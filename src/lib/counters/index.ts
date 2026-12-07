import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/*
 * Counters on Durable Objects (cf-worker-entry.mjs: UserState, PostStats, ExamBoard).
 * Postgres stays the source of truth; these are kept-up-to-date copies that let busy reads skip
 * the database. Every helper is best-effort: without the binding (next start, tests) or on an
 * error it returns null and the caller reads Postgres as before.
 */

type Namespace<T> = { idFromName(name: string): unknown; get(id: unknown): T };

export function stub<T>(binding: "USER_STATE" | "POST_STATS" | "EXAM_BOARD", name: string): T | null {
  try {
    const ns = (getCloudflareContext().env as unknown as Record<string, Namespace<T> | undefined>)[binding];
    return ns ? ns.get(ns.idFromName(name)) : null;
  } catch {
    return null;
  }
}

/** Run a counter call; null when counters are unavailable or the call fails. */
export async function safe<T>(fn: () => Promise<T> | undefined | null, label: string): Promise<T | null> {
  try {
    const p = fn();
    return p ? await p : null;
  } catch (err) {
    console.warn(`[counters] ${label}:`, err instanceof Error ? err.message : err);
    return null;
  }
}
