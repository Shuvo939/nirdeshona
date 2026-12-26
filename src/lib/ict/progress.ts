import "server-only";

import { and, count, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { formatNumber } from "@/lib/i18n/config";
import { ictActivity, ictChallengePasses, ictPrefs, ictProgress, ictProjects } from "@/lib/db/schema";

import { CHALLENGES } from "./challenges";
import { checkChapter, checkDue, checkKey, CHECK_SLUG } from "./chapter-check";
import { ALL_LESSONS, byKey, CHAPTERS } from "./content";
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

export const PROJECT_LIMIT = 60;
export const FILE_LIMIT = 6;
export const FILE_BYTES = 64 * 1024;
export const ACTIVITY_KINDS = ["lesson", "check", "lab", "run", "challenge", "tutor"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** Today in Bangladesh (YYYY-MM-DD), the day students count in. */
export function dhakaDay(d = new Date()): string {
  return new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10);
}

export async function bumpActivity(userId: string, kind: ActivityKind, by = 1) {
  await db
    .insert(ictActivity)
    .values({ userId, day: dhakaDay(), kind, count: by })
    .onConflictDoUpdate({ target: [ictActivity.userId, ictActivity.day, ictActivity.kind], set: { count: sql`${ictActivity.count} + ${by}` } });
}

/** Saves a lesson visit, completion or knowledge-check result (also a chapter's own check, "ch1/test"). */
export async function recordLesson(userId: string, key: string, input: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) {
  const n = byKey(key)?.chapter.n ?? checkChapter(key);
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
  const n = byKey(key)?.chapter.n;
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
  if (!CHALLENGES.some((c) => c.key === key)) return false;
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
  const today = dhakaDay();
  const byLesson = new Map(rows.map((r) => [r.lesson, r]));
  const lessons = Object.fromEntries(rows.map((r) => [r.lesson, { done: !!r.done, best: r.bestScore, last: r.lastScore, total: r.total, tries: r.tries, answers: r.answers ?? null, history: r.history ?? [], parts: r.parts ?? null }]));

  const chapters = CHAPTERS.map((c) => {
    const keys = c.lessons.map((l) => `ch${c.n}/${l.slug}`);
    const done = keys.filter((k) => byLesson.get(k)?.done).length;
    const scored = keys.map((k) => byLesson.get(k)).filter((r) => r && r.total > 0);
    const accuracy = scored.length ? Math.round((scored.reduce((n, r) => n + r!.lastScore / r!.total, 0) / scored.length) * 100) : null;
    return { n: c.n, slug: c.slug, title: c.title, lessons: keys.length, done, accuracy };
  });

  // Weak: the latest knowledge check under 60 %.
  const weak = rows
    .filter((r) => r.total > 0 && r.lastScore / r.total < 0.6)
    .map((r) => ({ key: r.lesson, score: r.lastScore, total: r.total, ...meta(r.lesson) }))
    .filter((r) => r.title)
    .slice(0, 6);

  // Next: a weak lesson first; otherwise the first lesson not done whose prerequisites are done.
  const isDone = (k: string) => !!byLesson.get(k)?.done;
  const lesson =
    weak[0] ??
    ALL_LESSONS.map((x) => ({ key: x.key, ...meta(x.key) })).find((x) => {
      const found = byKey(x.key)!;
      return !isDone(x.key) && (found.lesson.prereq ?? []).every(isDone);
    }) ??
    null;
  // A finished chapter's check comes before the next chapter.
  const due = weak[0] ? null : checkDue(CHAPTERS.map((c) => ({ n: c.n, keys: c.lessons.map((l) => `ch${c.n}/${l.slug}`) })), lesson?.key ?? null, isDone, (k) => byLesson.has(k));
  const dueIn = due ? CHAPTERS.find((c) => c.n === due) : null;
  const nextLesson = dueIn ? { key: checkKey(dueIn.n), title: `অধ্যায় ${formatNumber(dueIn.n, "bn")} যাচাই`, chapter: dueIn.slug, chapterTitle: dueIn.title, lesson: CHECK_SLUG } : lesson;

  const activeDays = [...new Set(days.filter((d) => d.count > 0).map((d) => d.day))].sort().reverse();
  const streak = streakOf(activeDays);
  const totals = days.reduce<Record<string, number>>((t, d) => ((t[d.kind] = (t[d.kind] ?? 0) + d.count), t), {});
  const doneRows = rows.filter((r) => r.done && !checkChapter(r.lesson));
  const done = doneRows.length;
  const challenges = passes.length;

  const badges = [
    { id: "first-lesson", got: done >= 1 },
    { id: "first-run", got: (totals.run ?? 0) >= 1 },
    { id: "lab-explorer", got: (totals.lab ?? 0) >= 10 },
    { id: "challenger", got: challenges >= 3 },
    { id: "coder", got: challenges >= 8 },
    { id: "streak-7", got: streak >= 7 },
    ...chapters.map((c) => ({ id: `chapter-${c.n}`, got: c.done === c.lessons })),
    { id: "finisher", got: done === ALL_LESSONS.length },
  ];
  // XP: lessons 20, each correct answer 2, challenges 30, active days 5 — a gentle count, not a race.
  const xp = done * 20 + rows.reduce((n, r) => n + r.bestScore * 2, 0) + challenges * 30 + activeDays.length * 5;

  return {
    lessons,
    chapters,
    weak,
    next: nextLesson,
    done,
    total: ALL_LESSONS.length,
    challenges: passes.map((p) => p.challenge),
    projects: projects[0]?.n ?? 0,
    streak,
    week: lastDays(days, 7),
    /** Lessons finished today, for the daily goal. */
    doneToday: doneRows.filter((r) => dhakaDay(r.done!) === today).length,
    prefs: prefs?.success ? prefs.data : null,
    activity: totals,
    badges,
    xp,
  };
}

function meta(key: string) {
  const f = byKey(key);
  return f ? { title: f.lesson.title, chapter: f.chapter.slug, chapterTitle: f.chapter.title, lesson: f.lesson.slug } : { title: "", chapter: "", chapterTitle: "", lesson: "" };
}

/** Days in a row with any activity, ending today or yesterday. */
export function streakOf(daysDesc: string[], today = dhakaDay()): number {
  if (!daysDesc.length) return 0;
  const dayMs = 86400_000;
  const t = Date.parse(today);
  let expect = Date.parse(daysDesc[0]) === t ? t : t - dayMs;
  let n = 0;
  for (const d of daysDesc) {
    const v = Date.parse(d);
    if (v === expect) {
      n++;
      expect -= dayMs;
    } else if (v < expect) break;
  }
  return n;
}

function lastDays(rows: { day: string; count: number }[], n: number) {
  const out: { day: string; count: number }[] = [];
  const t = Date.parse(dhakaDay());
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(t - i * 86400_000).toISOString().slice(0, 10);
    out.push({ day, count: rows.filter((r) => r.day === day).reduce((s, r) => s + r.count, 0) });
  }
  return out;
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

