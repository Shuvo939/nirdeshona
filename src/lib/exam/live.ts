import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, type AnswerResponse } from "@/lib/db/schema";

import { ownerOf } from "./owner";

/*
 * Live exam state on Cloudflare Durable Objects (cf-worker-entry.mjs → ExamAttempt).
 *
 * On Workers every running attempt has its own small object holding answers, time per question,
 * flags and tab events. Autosaves never touch Postgres; the object's alarm closes the attempt at the
 * server deadline and the submit queue writes it to Postgres in batches (finalizeAttempts).
 * Elsewhere (next dev / next start, tests) `liveStore()` is null and the old database path is used.
 */

export type LiveAnswer = { questionId: string; response: AnswerResponse | null; timeSpentMs: number; flagged: boolean };
export type SaveItem = { questionId: string; response?: AnswerResponse | null; timeSpentMs?: number; flagged?: boolean };
type Fail = { error: "uninitialized" | "not_yours" | "closed" | "invalid" };

type AttemptStub = {
  init(
    meta: { attemptId: string; userId: string; startedAt: number; expiresAt: number; questions: string[]; locked?: string[] },
    seed?: LiveAnswer[],
  ): Promise<{ status: string }>;
  save(userId: string, items: SaveItem[]): Promise<{ ok: true; savedAt: number } | Fail>;
  event(userId: string, type: string): Promise<{ ok: true } | Fail>;
  snapshot(userId: string | null): Promise<{ status: "open" | "closed"; answers: LiveAnswer[] } | Fail>;
  submit(userId: string | null): Promise<{ status: "closed" } | Fail>;
  drain(): Promise<{ attemptId: string; userId: string; answers: LiveAnswer[]; events: { at: string; type: string }[] } | null>;
  done(): Promise<boolean>;
};

type Namespace = { idFromName(name: string): unknown; get(id: unknown): AttemptStub };

function namespace(): Namespace | null {
  try {
    return (getCloudflareContext().env as unknown as { EXAM_ATTEMPT?: Namespace }).EXAM_ATTEMPT ?? null;
  } catch {
    return null;
  }
}

/** True on Workers, where running attempts live in Durable Objects. */
export function liveEnabled(): boolean {
  return namespace() !== null;
}

export function liveStore(attemptId: string): AttemptStub | null {
  const ns = namespace();
  return ns ? ns.get(ns.idFromName(attemptId)) : null;
}

/**
 * Create the object for an attempt that is still running in Postgres but has no object yet
 * (started before this feature shipped, or its storage was lost). Returns false when the attempt
 * is not running any more.
 */
export async function hydrate(stub: AttemptStub, attemptId: string): Promise<boolean> {
  const [a] = await db
    .select({ userId: examAttempts.userId, guestId: examAttempts.guestId, status: examAttempts.status, startedAt: examAttempts.startedAt, expiresAt: examAttempts.expiresAt, layout: examAttempts.layout })
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId));
  if (!a || a.status !== "in_progress") return false;
  const rows = await db
    .select({ questionId: attemptAnswers.questionId, response: attemptAnswers.response, timeSpentMs: attemptAnswers.timeSpentMs, flagged: attemptAnswers.flagged })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attemptId));
  await stub.init(
    { attemptId, userId: ownerOf(a), startedAt: a.startedAt.getTime(), expiresAt: a.expiresAt.getTime(), questions: a.layout.questions, locked: a.layout.locked },
    rows.filter((r) => r.response != null || r.timeSpentMs > 0 || r.flagged),
  );
  return true;
}

/** Call a method on the attempt's object, creating the object from Postgres once if needed. */
export async function withLive<T>(attemptId: string, call: (stub: AttemptStub) => Promise<T | Fail>): Promise<T | Fail | null> {
  const stub = liveStore(attemptId);
  if (!stub) return null;
  const first = await call(stub);
  if (!isFail(first) || first.error !== "uninitialized") return first;
  if (!(await hydrate(stub, attemptId))) return { error: "closed" };
  return call(stub);
}

export function isFail(x: unknown): x is Fail {
  return !!x && typeof x === "object" && "error" in x;
}
