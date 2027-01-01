import "server-only";

import { and, count, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { ictActivity, ictChallengePasses, ictPrefs, ictProgress, ictProjects, ictShares } from "@/lib/db/schema";

import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import type { Keeper, ResultInput } from "@/lib/course-kit/progress-api";
import { bestOf, joined } from "@/lib/course-kit/store";
import { dhakaDay } from "@/lib/course-kit/summary";

import { checkChapter } from "./chapter-check";
import { ictCompleteLesson } from "./course";
import type { LessonPart } from "./left";
import type { IctPrefs } from "./prefs";
import { MAX_FILE, tooBig, type ProjectKind } from "./studio";

/*
 * What a student did in HSC ICT. Lessons and labs are public pages (cached for everyone); a
 * signed-in student's progress comes from /api/ict/me and is written by /api/ict/* — never in
 * the page render.
 */

export { dhakaDay, streakOf } from "@/lib/course-kit/summary";

export const PROJECT_LIMIT = 60;
export const FILE_BYTES = MAX_FILE;
export const ACTIVITY_KINDS = ["lesson", "check", "lab", "run", "challenge", "tutor"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export async function bumpActivity(userId: string, kind: ActivityKind, by = 1) {
  await db
    .insert(ictActivity)
    .values({ userId, day: dhakaDay(), kind, count: by })
    .onConflictDoUpdate({ target: [ictActivity.userId, ictActivity.day, ictActivity.kind], set: { count: sql`${ictActivity.count} + ${by}` } });
}

/** Saves a lesson visit, completion or knowledge-check result (also a chapter's own check, "ch1/test"). */
export async function recordLesson(userId: string, key: string, input: ResultInput) {
  const n = byKeyIn(await kitContent("ict", true), key)?.chapter.n ?? checkChapter(key);
  if (!n) return null;
  const chapter = `ch${n}`;
  const total = Math.max(0, Math.min(50, input.total ?? 0));
  const score = Math.max(0, Math.min(total, input.score ?? 0));
  const hasScore = input.score !== undefined && total > 0;
  const now = new Date();
  const answers = hasScore && Array.isArray(input.answers) && input.answers.length <= 50 && JSON.stringify(input.answers).length <= 16_000 ? input.answers : null;
  const one = { s: score, t: total, at: now.toISOString(), ...(input.id ? { id: input.id } : {}) };
  const entry = JSON.stringify([one]);
  const kept = await db
    .insert(ictProgress)
    .values({ userId, lesson: key, chapter, done: input.done ? now : null, bestScore: hasScore ? score : 0, lastScore: hasScore ? score : 0, total: hasScore ? total : 0, tries: hasScore ? 1 : 0, answers, history: hasScore ? [one] : [], parts: [], updatedAt: now })
    .onConflictDoUpdate({
      target: [ictProgress.userId, ictProgress.lesson],
      set: {
        done: input.done ? sql`coalesce(${ictProgress.done}, ${now.toISOString()}::timestamptz)` : ictProgress.done,
        ...(hasScore
          ? {
              bestScore: bestOf(ictProgress, sql`${score}`, sql`${total}`),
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
      // The same result a second time (its answer got lost on the way): it counts once.
      ...(hasScore && input.id ? { setWhere: sql`not ${ictProgress.history} @> ${JSON.stringify([{ id: input.id }])}::jsonb` } : {}),
    })
    .returning({ lesson: ictProgress.lesson });
  if (kept.length) await bumpActivity(userId, hasScore ? "check" : "lesson");
  // The course system's own record (enrolment, lesson_progress, certificate).
  const course = input.done ? await ictCompleteLesson(userId, key).catch(() => null) : null;
  return { key, chapter, course };
}

/** Remembers that parts of a lesson (a lab, a run, a written question…) were tried, once each. */
export async function recordParts(userId: string, key: string, parts: LessonPart[]) {
  const n = byKeyIn(await kitContent("ict", true), key)?.chapter.n;
  if (!n) return false;
  await db
    .insert(ictProgress)
    .values({ userId, lesson: key, chapter: `ch${n}`, parts })
    .onConflictDoUpdate({
      target: [ictProgress.userId, ictProgress.lesson],
      set: { parts: joined(ictProgress.parts, parts) },
    });
  return true;
}

/** How HSC ICT keeps what comes to its progress API. */
export const ictKeeper: Keeper = { record: recordLesson, parts: recordParts, bump: bumpActivity };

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
  if (!Array.isArray(files) || files.length === 0) return null;
  const out: ProjectFile[] = [];
  const names = new Set<string>();
  for (const f of files) {
    const name = String(f?.name ?? "").trim().slice(0, 60);
    const code = String(f?.code ?? "");
    if (!name || !/^[\w.\- ]+$/.test(name) || names.has(name) || new TextEncoder().encode(code).length > FILE_BYTES) return null;
    names.add(name);
    out.push({ name, code });
  }
  return tooBig(out) ? null : out;
}

export async function listProjects(userId: string) {
  return db
    .select({ id: ictProjects.id, title: ictProjects.title, kind: ictProjects.kind, updatedAt: ictProjects.updatedAt, shared: sql<boolean>`exists (select 1 from ${ictShares} s where s.project_id = ${sql.raw('"ict_projects"."id"')} and s.ended_at is null)` })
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

export async function createProject(userId: string, input: { title: string; kind: ProjectKind; files: ProjectFile[] }) {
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

