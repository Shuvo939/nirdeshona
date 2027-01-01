import "server-only";

import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { db } from "@/lib/db";
import { kitActivity, kitPrefs, kitProgress } from "@/lib/db/schema";
import { checkChapter } from "@/lib/ict/chapter-check";
import type { LessonPart } from "@/lib/ict/left";
import type { IctPrefs } from "@/lib/ict/prefs";

import { kitCompleteLesson } from "./access";
import { byKeyIn, type KitContent } from "./content";
import { keyOfKit } from "./kit";
import type { Keeper, ResultInput } from "./progress-api";
import { checkRounds } from "./sets";
import { dhakaDay } from "./summary";

/*
 * Progress in the courses of the kit (kit_* tables). Lesson pages are the same for everyone; a signed-in
 * learner's part is read and written through /api/course/<kit>/*. HSC ICT has its own (lib/ict/progress.ts).
 */
export type KitActivity = "lesson" | "check" | "lab" | "run" | "challenge" | "tutor";

export async function bumpKit(c: KitContent, userId: string, kind: KitActivity, by = 1) {
  await db
    .insert(kitActivity)
    .values({ userId, course: c.kit.id, day: dhakaDay(), kind, count: by })
    .onConflictDoUpdate({ target: [kitActivity.userId, kitActivity.course, kitActivity.day, kitActivity.kind], set: { count: sql`${kitActivity.count} + ${by}` } });
}

/** Is this a lesson, or the check of a unit that has lessons and is answered in the browser? One marked on the server (./papers.ts) isn't the browser's to save. */
export function knownKey(c: KitContent, key: string): boolean {
  if (byKeyIn(c, key)) return true;
  const n = checkChapter(key);
  return n !== null && keyOfKit(c.kit, key) && c.units.some((u) => u.n === n && u.lessons.length > 0) && !checkRounds(c, n);
}

/** Saves a finished lesson or the result of a check (a lesson's, or a unit's "m5/test"). */
export async function recordKitLesson(c: KitContent, userId: string, key: string, input: ResultInput, /** A practice set marked on the server ("set5/verbs-01"): not a lesson, so the browser cannot save one itself. */ set = false) {
  if (!set && !knownKey(c, key)) return null;
  const total = Math.max(0, Math.min(50, input.total ?? 0));
  const score = Math.max(0, Math.min(total, input.score ?? 0));
  const scored = input.score !== undefined && total > 0;
  const now = new Date();
  const answers = scored && Array.isArray(input.answers) && input.answers.length <= 50 && JSON.stringify(input.answers).length <= 16_000 ? input.answers : null;
  const one = { s: score, t: total, at: now.toISOString(), ...(input.id ? { id: input.id } : {}) };
  const kept = await db
    .insert(kitProgress)
    .values({ userId, course: c.kit.id, lesson: key, done: input.done ? now : null, ...(scored ? { bestScore: score, lastScore: score, total, tries: 1, answers, history: [one] } : {}), parts: [], updatedAt: now })
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: {
        ...(input.done ? { done: sql`coalesce(${kitProgress.done}, ${now.toISOString()}::timestamptz)` } : {}),
        ...(scored
          ? {
              bestScore: bestOf(kitProgress, sql`${score}`, sql`${total}`),
              lastScore: score,
              total,
              tries: sql`${kitProgress.tries} + 1`,
              answers: answers ? sql`${JSON.stringify(answers)}::jsonb` : sql`null`,
              // Append this attempt, keep the latest 30.
              history: sql`(select coalesce(jsonb_agg(e.v order by e.n), '[]'::jsonb) from (select v, n from jsonb_array_elements(${kitProgress.history} || ${JSON.stringify([one])}::jsonb) with ordinality as a(v, n) order by n desc limit 30) e)`,
            }
          : {}),
        updatedAt: now,
      },
      // The same result a second time (its answer got lost on the way): it counts once.
      ...(scored && input.id ? { setWhere: sql`not ${kitProgress.history} @> ${JSON.stringify([{ id: input.id }])}::jsonb` } : {}),
    })
    .returning({ lesson: kitProgress.lesson });
  if (kept.length) await bumpKit(c, userId, scored ? "check" : "lesson");
  // The course system's own record (enrolment, lesson_progress, certificate).
  return { course: input.done ? await kitCompleteLesson(c, userId, key).catch(() => null) : null };
}

/**
 * The best result so far. A check that now has another number of questions (it was 30 small ones, it is one question of the paper) keeps
 * the old best in proportion; the attempts themselves stay in `history` as they were.
 */
export const bestOf = (row: { bestScore: AnyPgColumn; total: AnyPgColumn }, score: SQL, total: SQL) => sql`greatest(case when ${row.total} > 0 and ${row.total} <> ${total}::int then floor(${row.bestScore}::numeric * ${total}::int / ${row.total})::int else ${row.bestScore} end, ${score}::int)`;

/** The practice sets of a paper, handed in together (./papers.ts): one statement for all. `id`: the paper, so that it counts once. */
export async function recordKitSets(c: KitContent, userId: string, rows: { key: string; score: number; total: number; answers: string[] }[], id: string) {
  const now = new Date();
  await db
    .insert(kitProgress)
    .values(rows.map((r) => ({ userId, course: c.kit.id, lesson: r.key, bestScore: r.score, lastScore: r.score, total: r.total, tries: 1, answers: r.answers, history: [{ s: r.score, t: r.total, at: now.toISOString(), id }], parts: [], updatedAt: now })))
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: {
        bestScore: bestOf(kitProgress, sql`excluded.best_score`, sql`excluded.total`),
        lastScore: sql`excluded.last_score`,
        total: sql`excluded.total`,
        tries: sql`${kitProgress.tries} + 1`,
        answers: sql`excluded.answers`,
        // Keep the latest 30.
        history: sql`(select coalesce(jsonb_agg(e.v order by e.n), '[]'::jsonb) from (select v, n from jsonb_array_elements(${kitProgress.history} || excluded.history) with ordinality as a(v, n) order by n desc limit 30) e)`,
        updatedAt: now,
      },
      setWhere: sql`not ${kitProgress.history} @> ${JSON.stringify([{ id }])}::jsonb`,
    });
  await bumpKit(c, userId, "check", rows.length);
}

/** The marks a learner gave themselves in a question in parts: counted once for a paper, and put right when they change their mind. */
export async function recordKitTicks(c: KitContent, userId: string, key: string, { score, total, id }: { score: number; total: number; id: string }) {
  const now = new Date();
  const one = { s: score, t: total, at: now.toISOString(), id };
  const again = sql`${kitProgress.history} @> ${JSON.stringify([{ id }])}::jsonb`;
  await db
    .insert(kitProgress)
    .values({ userId, course: c.kit.id, lesson: key, bestScore: score, lastScore: score, total, tries: 1, answers: null, history: [one], parts: [], updatedAt: now })
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: {
        // The best of the other tries and this one.
        bestScore: sql`greatest(${score}::int, coalesce((select max((v->>'s')::int) from jsonb_array_elements(${kitProgress.history}) v where v->>'id' is distinct from ${id}), 0))`,
        lastScore: score,
        total,
        tries: sql`${kitProgress.tries} + case when ${again} then 0 else 1 end`,
        history: sql`(select coalesce(jsonb_agg(e.v order by e.n), '[]'::jsonb) from (select v, n from jsonb_array_elements((select coalesce(jsonb_agg(h), '[]'::jsonb) from jsonb_array_elements(${kitProgress.history}) h where h->>'id' is distinct from ${id}) || ${JSON.stringify([one])}::jsonb) with ordinality as a(v, n) order by n desc limit 30) e)`,
        updatedAt: now,
      },
    });
  await bumpKit(c, userId, "check");
}

/** Remembers once that parts of a lesson (a lab, a written question) were tried. */
export async function recordKitParts(c: KitContent, userId: string, key: string, parts: LessonPart[]) {
  if (!byKeyIn(c, key)) return false;
  await db
    .insert(kitProgress)
    .values({ userId, course: c.kit.id, lesson: key, parts })
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: { parts: joined(kitProgress.parts, parts) },
    });
  return true;
}

/** Both lists as one, nothing twice. */
export const joined = (had: AnyPgColumn, more: LessonPart[]) => sql`(select jsonb_agg(distinct e) from jsonb_array_elements(coalesce(${had}, '[]'::jsonb) || ${JSON.stringify(more)}::jsonb) e)`;

/** How a course of the kit keeps what comes to its progress API. */
export const kitKeeper = (c: KitContent): Keeper => ({
  record: (userId, key, input) => recordKitLesson(c, userId, key, input),
  parts: (userId, key, parts) => recordKitParts(c, userId, key, parts),
  bump: (userId, kind, by) => bumpKit(c, userId, kind, by),
});

export async function saveKitPrefs(c: KitContent, userId: string, p: IctPrefs) {
  const marks = Object.fromEntries(Object.entries(p.marks).filter(([k]) => keyOfKit(c.kit, k)));
  const row = { settings: p.settings, marks, updatedAt: new Date() };
  await db.insert(kitPrefs).values({ userId, course: c.kit.id, ...row }).onConflictDoUpdate({ target: [kitPrefs.userId, kitPrefs.course], set: row });
}
