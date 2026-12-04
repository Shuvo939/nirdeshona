import "server-only";

import { and, avg, count, desc, eq, inArray, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { exerciseAttempts, exercises } from "@/lib/db/schema";

import { check, percent } from "./check";
import { exerciseRefs } from "./embed";
import { ASSESSABLE, type DataOf, type ExercisePayload, type Kind, type ResponseOf, type Result, type Settings } from "./model";
import { readSettings } from "./settings";
import { toView } from "./view";

type Row = typeof exercises.$inferSelect;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Server-checked only when the kind can be judged; self-study kinds always run in the browser. */
export function isAssessed(kind: Kind, s: Settings): boolean {
  return s.mode === "assessed" && ASSESSABLE.has(kind);
}

/** What the page sends to the browser: full data for practice, an answer-free view for assessed blocks. */
export function toPayload(row: Row): ExercisePayload {
  const settings = readSettings(row.settings);
  const base = { id: row.id, slug: row.slug, title: row.title, kind: row.kind, settings };
  if (isAssessed(row.kind, settings)) {
    return { ...base, explanation: null, view: toView(row.kind, row.data as never, { shuffle: settings.shuffle, seed: row.id }) } as ExercisePayload;
  }
  return { ...base, explanation: row.explanation, data: row.data } as ExercisePayload;
}

/**
 * Exercises referenced by `::exercise[…]` lines in a Markdown body, keyed by the reference.
 * `drafts` (admin preview) also loads unpublished ones.
 */
export async function exercisesFor(markdown: string, opts: { drafts?: boolean } = {}): Promise<Record<string, ExercisePayload>> {
  const refs = exerciseRefs(markdown);
  if (refs.length === 0) return {};
  const ids = refs.filter((r) => UUID.test(r));
  const where = ids.length ? or(inArray(exercises.slug, refs), inArray(exercises.id, ids)) : inArray(exercises.slug, refs);
  const rows = await db
    .select()
    .from(exercises)
    .where(opts.drafts ? where : and(where, eq(exercises.status, "published")));
  const out: Record<string, ExercisePayload> = {};
  for (const row of rows) {
    const p = toPayload(row);
    if (refs.includes(row.slug)) out[row.slug] = p;
    if (refs.includes(row.id)) out[row.id] = p;
  }
  return out;
}

export async function getExercise(id: string): Promise<Row | null> {
  if (!UUID.test(id)) return null;
  const [row] = await db.select().from(exercises).where(eq(exercises.id, id));
  return row ?? null;
}

export function checkOnServer(row: Row, response: unknown): Result {
  const s = readSettings(row.settings);
  return check(row.kind, row.data as DataOf[Kind], response as ResponseOf[Kind], s);
}

export async function attemptsUsed(exerciseId: string, userId: string): Promise<number> {
  const [r] = await db
    .select({ n: count() })
    .from(exerciseAttempts)
    .where(and(eq(exerciseAttempts.exerciseId, exerciseId), eq(exerciseAttempts.userId, userId)));
  return r?.n ?? 0;
}

export async function saveAttempt(row: Row, userId: string, r: Pick<Result, "score" | "max" | "marks">, checkedBy: "server" | "browser") {
  const s = readSettings(row.settings);
  const pct = percent(r);
  await db.insert(exerciseAttempts).values({
    exerciseId: row.id,
    userId,
    score: r.score,
    max: r.max,
    percent: pct,
    passed: pct >= s.passPercent,
    checkedBy,
    marks: r.marks,
  });
}

/** Admin: attempts, average, pass rate and the questions/items most often wrong. */
export async function exerciseStats(exerciseId: string) {
  const [totals] = await db
    .select({
      attempts: count(),
      readers: sql<number>`count(distinct ${exerciseAttempts.userId})::int`,
      avgPercent: avg(exerciseAttempts.percent),
      passed: sql<number>`count(*) filter (where ${exerciseAttempts.passed})::int`,
    })
    .from(exerciseAttempts)
    .where(eq(exerciseAttempts.exerciseId, exerciseId));
  const recent = await db
    .select({ marks: exerciseAttempts.marks })
    .from(exerciseAttempts)
    .where(eq(exerciseAttempts.exerciseId, exerciseId))
    .orderBy(desc(exerciseAttempts.createdAt))
    .limit(500);
  const tally = new Map<string, { right: number; total: number }>();
  for (const { marks } of recent)
    for (const [k, ok] of Object.entries(marks ?? {})) {
      const t = tally.get(k) ?? { right: 0, total: 0 };
      t.total++;
      if (ok) t.right++;
      tally.set(k, t);
    }
  const hardest = [...tally.entries()]
    .filter(([, t]) => t.total >= 3)
    .map(([key, t]) => ({ key, wrongRate: Math.round(((t.total - t.right) / t.total) * 100), total: t.total }))
    .sort((a, b) => b.wrongRate - a.wrongRate)
    .slice(0, 8);
  return {
    attempts: totals?.attempts ?? 0,
    readers: totals?.readers ?? 0,
    avgPercent: totals?.avgPercent ? Math.round(Number(totals.avgPercent)) : null,
    passRate: totals?.attempts ? Math.round(((totals.passed ?? 0) / totals.attempts) * 100) : null,
    hardest,
  };
}
