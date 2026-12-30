import "server-only";

import { and, count, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { ictActivity, ictChallengePasses, ictPrefs, ictProgress, ictProjects } from "@/lib/db/schema";

import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { dhakaDay, summarise } from "@/lib/course-kit/summary";

import { checkChapter } from "./chapter-check";
import { ictCompleteLesson } from "./course";
import type { LessonPart } from "./left";
import type { IctPrefs } from "./prefs";
import { PrefsBody } from "./prefs-schema";
import type { CodeLang } from "./types";

/*
 * What a student did in HSC ICT. Lessons and labs are public pages (cached for everyone); a
 * signed-in student's progress comes from /api/ict/me and is written by /api/ict/* — never in
 * the page render.
 */

export { dhakaDay, streakOf } from "@/lib/course-kit/summary";

export const PROJECT_LIMIT = 60;
export const FILE_LIMIT = 6;
export const FILE_BYTES = 64 * 1024;
export const ACTIVITY_KINDS = ["lesson", "check", "lab", "run", "challenge", "tutor"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export async function bumpActivity(userId: string, kind: ActivityKind, by = 1) {
  await db
    .insert(ictActivity)
    .values({ userId, day: dhakaDay(), kind, count: by })
    .onConflictDoUpdate({ target: [ictActivity.userId, ictActivity.day, ictActivity.kind], set: { count: sql`${ictActivity.count} + ${by}` } });
}

/** Saves a lesson visit, completion or knowledge-check result (also a chapter's own check, "ch1/test"). */
export async function recordLesson(userId: string, key: string, input: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) {
  const n = byKeyIn(await kitContent("ict", true), key)?.chapter.n ?? checkChapter(key);
  if (!n) return null;
  const chapter = `ch${n}`;
  const total = Math.max(0, Math.min(50, input.total ?? 0));
  const score = Math.max(0, Math.min(total, input.score ?? 0));
  const hasScore = input.score !== undefined && total > 0;
  const now = new Date();
  const answers = hasScore && Array.isArray(input.answers) && input.answers.length <= 50 && JSON.stringify(input.answers).length <= 16_000 ? input.answers : null;
  const entry = JSON.stringify([{ s: score, t: total, at: now.toISOString() }]);
  await db
    .insert(ictProgress)
    .values({ userId, lesson: key, chapter, done: input.done ? now : null, bestScore: hasScore ? score : 0, lastScore: hasScore ? score : 0, total: hasScore ? total : 0, tries: hasScore ? 1 : 0, answers, history: hasScore ? [{ s: score, t: total, at: now.toISOString() }] : [], parts: [], updatedAt: now })
    .onConflictDoUpdate({
      target: [ictProgress.userId, ictProgress.lesson],
      set: {
        done: input.done ? sql`coalesce(${ictProgress.done}, ${now.toISOString()}::timestamptz)` : ictProgress.done,
        ...(hasScore
          ? {
              bestScore: sql`greatest(${ictProgress.bestScore}, ${score})`,
              lastScore: score,
              total,
              tries: sql`${ictProgress.tries} + 1`,
              answers: answers ? sql`${JSON.stringify(answers)}::jsonb` : sql`null`,
              // Append this attempt, keep the latest 30.
              history: sql`(select coalesce(jsonb_agg(e.v order by e.n), '[]'::jsonb) from (select v, n from jsonb_array_elements(${ictProgress.history} || ${entry}::jsonb) with ordinality as a(v, n) order by n desc limit 30) e)`,
            }
          : {}),
        updatedAt: now,
      },
    });
  await bumpActivity(userId, hasScore ? "check" : "lesson");
  // The course system's own record (enrolment, lesson_progress, certificate).
  const course = input.done ? await ictCompleteLesson(userId, key).catch(() => null) : null;
  return { key, chapter, course };
}

/** Remembers that a part of a lesson (a lab, a run, a written question…) was tried, once. */
export async function recordPart(userId: string, key: string, part: LessonPart) {
  const n = byKeyIn(await kitContent("ict", true), key)?.chapter.n;
  if (!n) return false;
  const one = JSON.stringify([part]);
  await db
    .insert(ictProgress)
    .values({ userId, lesson: key, chapter: `ch${n}`, parts: [part] })
    .onConflictDoUpdate({
      target: [ictProgress.userId, ictProgress.lesson],
      set: { parts: sql`case when ${ictProgress.parts} @> ${one}::jsonb then ${ictProgress.parts} else coalesce(${ictProgress.parts}, '[]'::jsonb) || ${one}::jsonb end` },
    });
  return true;
}

export async function passChallenge(userId: string, key: string, code: string) {
  if (!(await kitContent("ict", true)).challenges.some((c) => c.key === key)) return false;
  await db
    .insert(ictChallengePasses)
    .values({ userId, challenge: key, code: code.slice(0, FILE_BYTES) })
    .onConflictDoUpdate({ target: [ictChallengePasses.userId, ictChallengePasses.challenge], set: { code: code.slice(0, FILE_BYTES), passedAt: new Date() } });
  await bumpActivity(userId, "challenge");
  return true;
}

/* ---------- projects ---------- */

export type ProjectFile = { name: string; code: string };

export function cleanFiles(files: ProjectFile[]): ProjectFile[] | null {
  if (!Array.isArray(files) || files.length === 0 || files.length > FILE_LIMIT) return null;
  const out: ProjectFile[] = [];
  const names = new Set<string>();
  for (const f of files) {
    const name = String(f?.name ?? "").trim().slice(0, 60);
    const code = String(f?.code ?? "");
    if (!name || !/^[\w.\- ]+$/.test(name) || names.has(name) || new TextEncoder().encode(code).length > FILE_BYTES) return null;
    names.add(name);
    out.push({ name, code });
  }
  return out;
}

export async function listProjects(userId: string) {
  return db
    .select({ id: ictProjects.id, title: ictProjects.title, kind: ictProjects.kind, updatedAt: ictProjects.updatedAt })
    .from(ictProjects)
    .where(eq(ictProjects.userId, userId))
    .orderBy(desc(ictProjects.updatedAt))
    .limit(PROJECT_LIMIT);
}

export async function getProject(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(ictProjects)
    .where(and(eq(ictProjects.id, id), eq(ictProjects.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function createProject(userId: string, input: { title: string; kind: CodeLang; files: ProjectFile[] }) {
  const [{ n }] = await db.select({ n: count() }).from(ictProjects).where(eq(ictProjects.userId, userId));
  if (n >= PROJECT_LIMIT) return { error: "limit" as const };
  const [row] = await db.insert(ictProjects).values({ userId, title: input.title.slice(0, 80), kind: input.kind, files: input.files }).returning({ id: ictProjects.id });
  return { id: row.id };
}

export async function updateProject(userId: string, id: string, input: { title?: string; files?: ProjectFile[] }) {
  const [row] = await db
    .update(ictProjects)
    .set({ ...(input.title ? { title: input.title.slice(0, 80) } : {}), ...(input.files ? { files: input.files } : {}), updatedAt: new Date() })
    .where(and(eq(ictProjects.id, id), eq(ictProjects.userId, userId)))
    .returning({ id: ictProjects.id, updatedAt: ictProjects.updatedAt });
  return row ?? null;
}

export async function deleteProject(userId: string, id: string) {
  const rows = await db.delete(ictProjects).where(and(eq(ictProjects.id, id), eq(ictProjects.userId, userId))).returning({ id: ictProjects.id });
  return rows.length > 0;
}

/* ---------- settings and bookmarks ---------- */

export async function savePrefs(userId: string, p: IctPrefs) {
  const row = { settings: p.settings, marks: p.marks, updatedAt: new Date() };
  await db.insert(ictPrefs).values({ userId, ...row }).onConflictDoUpdate({ target: ictPrefs.userId, set: row });
}

/* ---------- the student's dashboard ---------- */

export type IctSummary = Awaited<ReturnType<typeof ictSummary>>;

/** Everything the course home shows a signed-in student — one round of small queries. */
export async function ictSummary(userId: string) {
  const since = new Date(Date.now() - 60 * 86400_000);
  const [rows, passes, days, projects, prefRows] = await Promise.all([
    db.select().from(ictProgress).where(eq(ictProgress.userId, userId)),
    db.select({ challenge: ictChallengePasses.challenge, passedAt: ictChallengePasses.passedAt }).from(ictChallengePasses).where(eq(ictChallengePasses.userId, userId)),
    db
      .select({ day: ictActivity.day, kind: ictActivity.kind, count: ictActivity.count })
      .from(ictActivity)
      .where(and(eq(ictActivity.userId, userId), gte(ictActivity.day, dhakaDay(since))))
      .orderBy(desc(ictActivity.day)),
    db.select({ n: count() }).from(ictProjects).where(eq(ictProjects.userId, userId)),
    db.select({ settings: ictPrefs.settings, marks: ictPrefs.marks }).from(ictPrefs).where(eq(ictPrefs.userId, userId)).limit(1),
  ]);
  const prefs = prefRows[0] ? PrefsBody.safeParse(prefRows[0]) : null;
  return summarise(await kitContent("ict", true), { rows, passes: passes.map((p) => p.challenge), days, projects: projects[0]?.n ?? 0, prefs: prefs?.success ? prefs.data : null });
}

/* ---------- admin ---------- */

export async function ictAdminStats() {
  const since = dhakaDay(new Date(Date.now() - 30 * 86400_000));
  const [students, lessons, perLesson, projects, passes, activity] = await Promise.all([
    db.select({ n: sql<number>`count(distinct ${ictProgress.userId})::int` }).from(ictProgress),
    db.select({ n: sql<number>`count(*) filter (where ${ictProgress.done} is not null and ${ictProgress.lesson} not like '%/test')::int` }).from(ictProgress),
    db
      .select({
        lesson: ictProgress.lesson,
        readers: sql<number>`count(*)::int`,
        done: sql<number>`count(*) filter (where ${ictProgress.done} is not null)::int`,
        accuracy: sql<number | null>`round(avg(case when ${ictProgress.total} > 0 then ${ictProgress.lastScore}::numeric / ${ictProgress.total} end) * 100)::int`,
      })
      .from(ictProgress)
      .groupBy(ictProgress.lesson),
    db.select({ n: count() }).from(ictProjects),
    db.select({ challenge: ictChallengePasses.challenge, n: sql<number>`count(*)::int` }).from(ictChallengePasses).groupBy(ictChallengePasses.challenge),
    db
      .select({ kind: ictActivity.kind, n: sql<number>`sum(${ictActivity.count})::int`, people: sql<number>`count(distinct ${ictActivity.userId})::int` })
      .from(ictActivity)
      .where(gte(ictActivity.day, since))
      .groupBy(ictActivity.kind),
  ]);
  return { students: students[0]?.n ?? 0, lessonsDone: lessons[0]?.n ?? 0, perLesson, projects: projects[0]?.n ?? 0, passes, activity };
}

