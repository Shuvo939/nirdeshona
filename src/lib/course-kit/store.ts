import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { kitActivity, kitPasses, kitPrefs, kitProgress } from "@/lib/db/schema";
import { checkChapter } from "@/lib/ict/chapter-check";
import type { LessonPart } from "@/lib/ict/left";
import type { IctPrefs } from "@/lib/ict/prefs";
import { PrefsBody } from "@/lib/ict/prefs-schema";

import { kitCompleteLesson } from "./access";
import { byKeyIn, type KitContent } from "./content";
import { keyOfKit } from "./kit";
import { dhakaDay, summarise } from "./summary";

/*
 * Progress in the courses of the kit (kit_* tables). Lesson pages are the same for everyone; a signed-in
 * learner's part is read and written through /api/course/<kit>/*. HSC ICT has its own (lib/ict/progress.ts).
 */
export type KitActivity = "lesson" | "check" | "lab" | "run" | "challenge" | "tutor";

export async function bumpKit(c: KitContent, userId: string, kind: KitActivity) {
  await db
    .insert(kitActivity)
    .values({ userId, course: c.kit.id, day: dhakaDay(), kind, count: 1 })
    .onConflictDoUpdate({ target: [kitActivity.userId, kitActivity.course, kitActivity.day, kitActivity.kind], set: { count: sql`${kitActivity.count} + 1` } });
}

/** Is this a lesson, or the check of a unit that has lessons? */
export function knownKey(c: KitContent, key: string): boolean {
  if (byKeyIn(c, key)) return true;
  const n = checkChapter(key);
  return n !== null && keyOfKit(c.kit, key) && c.units.some((u) => u.n === n && u.lessons.length > 0);
}

/** Saves a finished lesson or the result of a check (a lesson's, or a unit's "m5/test"). */
export async function recordKitLesson(c: KitContent, userId: string, key: string, input: { done?: boolean; score?: number; total?: number; answers?: unknown[] }, /** A practice set marked on the server ("set5/verbs-01"): not a lesson, so the browser cannot save one itself. */ set = false) {
  if (!set && !knownKey(c, key)) return null;
  const total = Math.max(0, Math.min(50, input.total ?? 0));
  const score = Math.max(0, Math.min(total, input.score ?? 0));
  const scored = input.score !== undefined && total > 0;
  const now = new Date();
  const answers = scored && Array.isArray(input.answers) && input.answers.length <= 50 && JSON.stringify(input.answers).length <= 16_000 ? input.answers : null;
  const one = { s: score, t: total, at: now.toISOString() };
  await db
    .insert(kitProgress)
    .values({ userId, course: c.kit.id, lesson: key, done: input.done ? now : null, ...(scored ? { bestScore: score, lastScore: score, total, tries: 1, answers, history: [one] } : {}), parts: [], updatedAt: now })
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: {
        ...(input.done ? { done: sql`coalesce(${kitProgress.done}, ${now.toISOString()}::timestamptz)` } : {}),
        ...(scored
          ? {
              bestScore: sql`greatest(${kitProgress.bestScore}, ${score})`,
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
    });
  await bumpKit(c, userId, scored ? "check" : "lesson");
  // The course system's own record (enrolment, lesson_progress, certificate).
  return { course: input.done ? await kitCompleteLesson(c, userId, key).catch(() => null) : null };
}

/** Remembers once that a part of a lesson (a lab, a written question) was tried. */
export async function recordKitPart(c: KitContent, userId: string, key: string, part: LessonPart) {
  if (!byKeyIn(c, key)) return false;
  const one = JSON.stringify([part]);
  await db
    .insert(kitProgress)
    .values({ userId, course: c.kit.id, lesson: key, parts: [part] })
    .onConflictDoUpdate({
      target: [kitProgress.userId, kitProgress.course, kitProgress.lesson],
      set: { parts: sql`case when ${kitProgress.parts} @> ${one}::jsonb then ${kitProgress.parts} else coalesce(${kitProgress.parts}, '[]'::jsonb) || ${one}::jsonb end` },
    });
  return true;
}

export async function saveKitPrefs(c: KitContent, userId: string, p: IctPrefs) {
  const marks = Object.fromEntries(Object.entries(p.marks).filter(([k]) => keyOfKit(c.kit, k)));
  const row = { settings: p.settings, marks, updatedAt: new Date() };
  await db.insert(kitPrefs).values({ userId, course: c.kit.id, ...row }).onConflictDoUpdate({ target: [kitPrefs.userId, kitPrefs.course], set: row });
}

/** Everything the course's pages show a signed-in learner: one round of small queries. */
export async function kitSummary(c: KitContent, userId: string) {
  const mine = c.kit.id;
  const [rows, passes, days, [saved]] = await Promise.all([
    db.select().from(kitProgress).where(and(eq(kitProgress.userId, userId), eq(kitProgress.course, mine))),
    db.select({ challenge: kitPasses.challenge }).from(kitPasses).where(and(eq(kitPasses.userId, userId), eq(kitPasses.course, mine))),
    db
      .select({ day: kitActivity.day, kind: kitActivity.kind, count: kitActivity.count })
      .from(kitActivity)
      .where(and(eq(kitActivity.userId, userId), eq(kitActivity.course, mine), gte(kitActivity.day, dhakaDay(new Date(Date.now() - 60 * 86400_000)))))
      .orderBy(desc(kitActivity.day)),
    db.select({ settings: kitPrefs.settings, marks: kitPrefs.marks }).from(kitPrefs).where(and(eq(kitPrefs.userId, userId), eq(kitPrefs.course, mine))).limit(1),
  ]);
  const prefs = saved ? PrefsBody.safeParse(saved) : null;
  return summarise(c, { rows, passes: passes.map((p) => p.challenge), days, projects: 0, prefs: prefs?.success ? prefs.data : null });
}
