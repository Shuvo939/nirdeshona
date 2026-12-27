import "server-only";

import { and, asc, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { chapters, competitionEntries, courses, enrollments, examSlotBookings, examSlots, exams, levels, profiles, studyChecks, studyFocus, studyPlans, studySessions, studyTasks, subjects } from "@/lib/db/schema";
import { pick, type Locale } from "@/lib/i18n/config";
import { myClass } from "@/lib/prefs";
import { subjectOrder, takesSubject } from "@/lib/syllabus/choices";

import { itemsOn, provedBy, type Activity, type Board, type Evidence, type NewSession, type RoutineSetup, type Session, type Task, type Work } from "./plan-items";
import { addDays, dhakaNow, MAX_SESSIONS, sortSessions } from "./planner-rules";
import { refreshReminder } from "./remind";

/*
 * Study planner: a member's own goal, weekly routine, one-off tasks (the coach's, or a missed
 * session on another day), ticks and the time really studied, plus the exams they already have on
 * the site. A routine that is replaced is kept and can come back; what is deleted waits in the Trash.
 */

export type PlannerExam = { id: string; slug: string; title: string; startsAt: Date; endsAt: Date; kind: "slot" | "registered" | "open" };
export type OldRoutine = { at: string; sessions: { weekday: number; startMin: number; minutes: number; subject: string }[] };

const UPCOMING_DAYS = 30;
const KEEP_OLD = 12;
export const MAX_TASKS = 300;

const mine = (userId: string) => and(eq(studySessions.userId, userId), isNull(studySessions.trashedAt));
const active = (userId: string) => and(mine(userId), isNull(studySessions.archivedAt));
const myTasks = (userId: string) => and(eq(studyTasks.userId, userId), isNull(studyTasks.trashedAt));
const dhakaDay = (column: typeof studySessions.createdAt) => sql<string>`to_char(${column} + interval '6 hours', 'YYYY-MM-DD')`;

export type Plan = { title: string | null; targetDate: string | null; remindMin: number | null; setup: RoutineSetup | null; missedUntil: string | null };

/** The goal; until they set one here, the exam date from their own setup. */
export async function getPlan(userId: string): Promise<Plan> {
  const [[plan], [p]] = await Promise.all([
    db.select({ title: studyPlans.title, targetDate: studyPlans.targetDate, remindMin: studyPlans.remindMin, setup: studyPlans.setup, missedUntil: studyPlans.missedUntil }).from(studyPlans).where(eq(studyPlans.userId, userId)),
    db.select({ at: profiles.targetExamAt }).from(profiles).where(eq(profiles.userId, userId)),
  ]);
  return { title: plan?.title ?? null, targetDate: plan?.targetDate ?? p?.at ?? null, remindMin: plan?.remindMin ?? null, setup: (plan?.setup as RoutineSetup | null) ?? null, missedUntil: plan?.missedUntil ?? null };
}

const workOf = { activity: sql<Activity>`activity`, courseSlug: courses.slug };

export async function getSessions(userId: string): Promise<Session[]> {
  const rows = await db
    .select({ id: studySessions.id, weekday: studySessions.weekday, startMin: studySessions.startMin, minutes: studySessions.minutes, subject: studySessions.subject, note: studySessions.note, ...workOf, subjectId: studySessions.subjectId, chapterId: studySessions.chapterId, courseId: studySessions.courseId, since: dhakaDay(studySessions.createdAt) })
    .from(studySessions)
    .leftJoin(courses, eq(courses.id, studySessions.courseId))
    .where(active(userId))
    .orderBy(asc(studySessions.weekday), asc(studySessions.startMin))
    .limit(MAX_SESSIONS);
  return sortSessions(rows);
}

/** Tasks on the days from–to, and those of a coach's plan that have no day yet. */
export async function getTasks(userId: string, from: string, to: string): Promise<Task[]> {
  const rows = await db
    .select({ id: studyTasks.id, day: studyTasks.day, startMin: studyTasks.startMin, minutes: studyTasks.minutes, title: studyTasks.title, note: studyTasks.note, ...workOf, subjectId: studyTasks.subjectId, chapterId: studyTasks.chapterId, courseId: studyTasks.courseId, source: sql<Task["source"]>`${studyTasks.source}`, doneAt: studyTasks.doneAt, auto: studyTasks.auto, movedFrom: studyTasks.movedFrom })
    .from(studyTasks)
    .leftJoin(courses, eq(courses.id, studyTasks.courseId))
    .where(and(myTasks(userId), gte(studyTasks.day, from), lte(studyTasks.day, to)))
    .orderBy(asc(studyTasks.day), asc(studyTasks.startMin))
    .limit(500);
  return rows.map(({ doneAt, ...t }) => ({ ...t, done: !!doneAt }));
}

/** The routine with its ticks between two days. Ticks of sessions that are gone, or moved to another weekday, come as `past`. */
export async function getBoard(userId: string, from: string, to: string): Promise<Board & { focus: { day: string; seconds: number }[] }> {
  const [sessions, tasks, ticks, focus] = await Promise.all([
    getSessions(userId),
    getTasks(userId, from, to),
    db
      .select({ id: studyChecks.sessionId, day: studyChecks.day, auto: studyChecks.auto, title: studySessions.subject, startMin: studySessions.startMin, minutes: studySessions.minutes, here: sql<boolean>`(${studySessions.archivedAt} is null and ${studySessions.trashedAt} is null and extract(dow from ${studyChecks.day})::int = ${studySessions.weekday})` })
      .from(studyChecks)
      .innerJoin(studySessions, eq(studySessions.id, studyChecks.sessionId))
      .where(and(eq(studyChecks.userId, userId), gte(studyChecks.day, from), lte(studyChecks.day, to)))
      .limit(2000),
    db
      .select({ day: studyFocus.day, seconds: sql<number>`sum(${studyFocus.seconds})::int` })
      .from(studyFocus)
      .where(and(eq(studyFocus.userId, userId), gte(studyFocus.day, from), lte(studyFocus.day, to)))
      .groupBy(studyFocus.day),
  ]);
  return {
    sessions,
    tasks,
    checks: ticks.filter((t) => t.here).map(({ id, day, auto }) => ({ id, day, auto })),
    past: ticks.filter((t) => !t.here).map(({ id, day, title, startMin, minutes }) => ({ id, day, title, startMin, minutes })),
    focus: focus.map((f) => ({ day: f.day, seconds: Number(f.seconds) })),
  };
}

/** Days in a row (ending today or yesterday) with something ticked. */
export async function plannerStreak(userId: string, now: Date = new Date()): Promise<number> {
  const today = dhakaNow(now).day;
  const rows = await db.execute<{ d: string }>(sql`
    select distinct d::text as d from (
      select day as d from study_checks where user_id = ${userId}
      union select day from study_tasks where user_id = ${userId} and done_at is not null and trashed_at is null
    ) x where d >= ${today}::date - 400 and d <= ${today}::date`);
  const days = new Set([...rows].map((r) => r.d));
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** Routines used before, the newest first. */
export async function oldRoutines(userId: string): Promise<OldRoutine[]> {
  const rows = await db
    .select({ at: studySessions.archivedAt, weekday: studySessions.weekday, startMin: studySessions.startMin, minutes: studySessions.minutes, subject: studySessions.subject })
    .from(studySessions)
    .where(and(mine(userId), isNotNull(studySessions.archivedAt)))
    .orderBy(desc(studySessions.archivedAt))
    .limit(KEEP_OLD * MAX_SESSIONS);
  const by = new Map<string, OldRoutine["sessions"]>();
  for (const { at, ...s } of rows) {
    const key = at!.toISOString();
    by.set(key, [...(by.get(key) ?? []), s]);
  }
  return [...by].map(([at, list]) => ({ at, sessions: sortSessions(list) }));
}

export type PlannerChoices = { subjects: { id: string; name: string; chapters: { id: string; name: string }[] }[]; courses: { id: string; slug: string; title: string }[] };

/** What a session can be tied to: the subjects of their class (their group and chosen ones) with chapters, and their courses. */
export async function plannerChoices(userId: string, lang: Locale): Promise<PlannerChoices> {
  const [who, going] = await Promise.all([
    myClass(userId),
    db.select({ id: courses.id, slug: courses.slug, title: courses.title }).from(enrollments).innerJoin(courses, eq(courses.id, enrollments.courseId)).where(eq(enrollments.userId, userId)).orderBy(desc(enrollments.enrolledAt)).limit(30),
  ]);
  if (!who) return { subjects: [], courses: going };
  const rows = await db
    .select({ id: subjects.id, slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn })
    .from(subjects)
    .innerJoin(levels, eq(levels.id, subjects.levelId))
    .where(and(eq(levels.slug, who.level), eq(subjects.hidden, false)))
    .limit(80);
  const own = rows.filter((s) => takesSubject(s.slug, who)).sort((a, b) => subjectOrder(a.slug) - subjectOrder(b.slug));
  const list = own.length
    ? await db
        .select({ id: chapters.id, subjectId: chapters.subjectId, nameBn: chapters.nameBn, nameEn: chapters.nameEn })
        .from(chapters)
        .where(and(inArray(chapters.subjectId, own.map((s) => s.id)), eq(chapters.hidden, false), eq(chapters.kind, "chapter")))
        .orderBy(asc(chapters.path), asc(chapters.sort))
        .limit(1500)
    : [];
  return { subjects: own.map((s) => ({ id: s.id, name: pick(s, "name", lang), chapters: list.filter((c) => c.subjectId === s.id).map((c) => ({ id: c.id, name: pick(c, "name", lang) })) })), courses: going };
}

/** The member's exam routine: booked slots first, then competitions entered, then live exams opening soon. */
export async function examRoutine(userId: string, now: Date = new Date()): Promise<PlannerExam[]> {
  const soon = new Date(now.getTime() + UPCOMING_DAYS * 86_400_000);
  const [slots, entered, open] = await Promise.all([
    db
      .select({ id: exams.id, slug: exams.slug, title: exams.title, startsAt: examSlots.startsAt, endsAt: examSlots.endsAt })
      .from(examSlotBookings)
      .innerJoin(examSlots, eq(examSlots.id, examSlotBookings.slotId))
      .innerJoin(exams, eq(exams.id, examSlotBookings.examId))
      .where(and(eq(examSlotBookings.userId, userId), gt(examSlots.endsAt, now), inArray(exams.status, ["scheduled", "open"]))),
    db
      .select({ id: exams.id, slug: exams.slug, title: exams.title, startsAt: exams.startsAt, endsAt: exams.endsAt })
      .from(competitionEntries)
      .innerJoin(exams, eq(exams.id, competitionEntries.examId))
      .where(and(eq(competitionEntries.userId, userId), gt(exams.endsAt, now), inArray(exams.status, ["scheduled", "open"]))),
    db
      .select({ id: exams.id, slug: exams.slug, title: exams.title, startsAt: exams.startsAt, endsAt: exams.endsAt })
      .from(exams)
      .where(and(eq(exams.mode, "live"), eq(exams.custom, false), isNull(exams.joinCode), inArray(exams.status, ["scheduled", "open"]), gt(exams.endsAt, now), lte(exams.startsAt, soon)))
      .orderBy(asc(exams.startsAt))
      .limit(8),
  ]);
  const out: PlannerExam[] = [];
  const seen = new Set<string>();
  const add = (rows: { id: string; slug: string; title: string; startsAt: Date | null; endsAt: Date | null }[], kind: PlannerExam["kind"]) => {
    for (const r of rows) {
      if (seen.has(r.id) || !r.startsAt || !r.endsAt) continue;
      seen.add(r.id);
      out.push({ id: r.id, slug: r.slug, title: r.title, startsAt: r.startsAt, endsAt: r.endsAt, kind });
    }
  };
  add(slots, "slot");
  add(entered, "registered");
  add(open, "open");
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).slice(0, 12);
}

/* ------------------------------------------------------------------ work that ticks itself */

/** What they did on the site between two Dhaka days, a day at a time. */
async function evidence(userId: string, from: string, to: string): Promise<Evidence[]> {
  const start = sql`${new Date(`${from}T00:00:00+06:00`).toISOString()}::timestamptz`;
  const end = sql`${new Date(`${addDays(to, 1)}T00:00:00+06:00`).toISOString()}::timestamptz`;
  const rows = await db.execute<{ kind: string; day: string; a: string | null; path: string | null; n: number }>(sql`
    select 'answer' as kind, to_char(ea.submitted_at + interval '6 hours', 'YYYY-MM-DD') as day, q.subject_id::text as a, coalesce(c.path, '') || '/' || coalesce(q.chapter_id::text, '') as path, count(*)::int as n
      from exam_attempts ea join attempt_answers aa on aa.attempt_id = ea.id join questions q on q.id = aa.question_id left join chapters c on c.id = q.chapter_id
      where ea.user_id = ${userId} and ea.submitted_at >= ${start} and ea.submitted_at < ${end} and aa.response is not null group by 2, 3, 4
    union all select 'exam', to_char(submitted_at + interval '6 hours', 'YYYY-MM-DD'), null, null, count(*)::int from exam_attempts where user_id = ${userId} and submitted_at >= ${start} and submitted_at < ${end} group by 2
    union all select 'review', to_char(updated_at + interval '6 hours', 'YYYY-MM-DD'), null, null, count(*)::int from review_cards where user_id = ${userId} and reps > 0 and updated_at >= ${start} and updated_at < ${end} group by 2
    union all select 'lesson', to_char(completed_at + interval '6 hours', 'YYYY-MM-DD'), course_id::text, null, count(*)::int from lesson_progress where user_id = ${userId} and completed_at >= ${start} and completed_at < ${end} group by 2, 3`);
  const by = new Map<string, Evidence>();
  for (const r of rows) {
    const e = by.get(r.day) ?? { day: r.day, answers: [], reviews: 0, lessons: [], exams: 0 };
    if (r.kind === "answer") e.answers.push({ subjectId: r.a, chapterIds: (r.path ?? "").split("/").filter(Boolean), n: Number(r.n) });
    else if (r.kind === "exam") e.exams += Number(r.n);
    else if (r.kind === "review") e.reviews += Number(r.n);
    else if (r.a) e.lessons.push(r.a);
    by.set(r.day, e);
  }
  return [...by.values()];
}

/** Ticks today's and yesterday's items whose work was done on the site. Nothing to look for, no query. */
export async function tickDone(userId: string, b: Board, today: string): Promise<Board> {
  const days = [addDays(today, -1), today];
  const open = days.flatMap((d) => itemsOn(b, d)).filter((i) => !i.done && i.activity !== "read");
  if (!open.length) return b;
  const found = await evidence(userId, days[0], today);
  const hit = open.filter((i) => found.some((e) => e.day === i.day && provedBy(i, e)));
  if (!hit.length) return b;
  const sessions = hit.filter((i) => i.kind === "session");
  const tasks = hit.filter((i) => i.kind === "task");
  if (sessions.length) await db.insert(studyChecks).values(sessions.map((i) => ({ sessionId: i.id, day: i.day, userId, auto: true }))).onConflictDoNothing();
  if (tasks.length) await db.update(studyTasks).set({ doneAt: new Date(), auto: true }).where(and(myTasks(userId), inArray(studyTasks.id, tasks.map((i) => i.id))));
  const ids = new Set(tasks.map((i) => i.id));
  return { ...b, checks: [...b.checks, ...sessions.map((i) => ({ id: i.id, day: i.day, auto: true }))], tasks: b.tasks.map((t) => (ids.has(t.id) ? { ...t, done: true, auto: true } : t)) };
}

/* ------------------------------------------------------------------ writes (callers check input) */

type PlanPatch = Partial<{ title: string | null; targetDate: string | null; remindMin: number | null; setup: Record<string, unknown> | null; missedUntil: string | null }>;
export async function savePlan(userId: string, patch: PlanPatch) {
  await db
    .insert(studyPlans)
    .values({ userId, ...patch })
    .onConflictDoUpdate({ target: studyPlans.userId, set: { ...patch, updatedAt: new Date() } });
  if ("remindMin" in patch) await refreshReminder(userId);
}

export async function sessionCount(userId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(studySessions).where(active(userId));
  return r?.n ?? 0;
}

const row = (w: Work) => ({ activity: w.activity, subjectId: w.subjectId, chapterId: w.chapterId, courseId: w.courseId });

export async function addSession(userId: string, s: NewSession): Promise<string> {
  const [r] = await db.insert(studySessions).values({ userId, weekday: s.weekday, startMin: s.startMin, minutes: s.minutes, subject: s.subject, note: s.note, ...row(s) }).returning({ id: studySessions.id });
  await refreshReminder(userId);
  return r.id;
}

/** A session on another weekday counts from today, so it isn't "missed" on days it wasn't there. */
export async function updateSession(userId: string, id: string, s: Partial<NewSession>): Promise<boolean> {
  const r = await db
    .update(studySessions)
    .set({ ...s, ...(s.weekday === undefined ? {} : { createdAt: sql`case when ${studySessions.weekday} = ${s.weekday} then ${studySessions.createdAt} else now() end` }) })
    .where(and(eq(studySessions.id, id), active(userId)))
    .returning({ id: studySessions.id });
  if (r.length) await refreshReminder(userId);
  return r.length > 0;
}

/** To the Trash (30 days). */
export async function deleteSession(userId: string, id: string) {
  await db.update(studySessions).set({ trashedAt: new Date() }).where(and(eq(studySessions.id, id), active(userId)));
}

/** Uses a new routine from today; the one before is kept (the last twelve are). */
export async function replaceRoutine(userId: string, list: NewSession[]) {
  await db.transaction(async (tx) => {
    const now = new Date();
    await tx.update(studySessions).set({ archivedAt: now }).where(active(userId));
    if (list.length) await tx.insert(studySessions).values(list.map((s) => ({ userId, weekday: s.weekday, startMin: s.startMin, minutes: s.minutes, subject: s.subject, note: s.note, ...row(s), createdAt: now })));
    const old = await tx.selectDistinct({ at: studySessions.archivedAt }).from(studySessions).where(and(mine(userId), isNotNull(studySessions.archivedAt))).orderBy(desc(studySessions.archivedAt)).offset(KEEP_OLD).limit(1);
    if (old[0]?.at) await tx.delete(studySessions).where(and(mine(userId), lte(studySessions.archivedAt, old[0].at)));
  });
  await refreshReminder(userId);
}

/** Back to a routine used before; the present one takes its place among the old ones. */
export async function restoreRoutine(userId: string, at: Date): Promise<boolean> {
  const ok = await db.transaction(async (tx) => {
    // The column keeps microseconds, the key only milliseconds.
    const that = and(mine(userId), gte(studySessions.archivedAt, at), lt(studySessions.archivedAt, new Date(at.getTime() + 1)));
    const [found] = await tx.select({ id: studySessions.id }).from(studySessions).where(that).limit(1);
    if (!found) return false;
    const now = new Date();
    const ids = (await tx.select({ id: studySessions.id }).from(studySessions).where(that)).map((x) => x.id);
    await tx.update(studySessions).set({ archivedAt: now }).where(active(userId));
    await tx.update(studySessions).set({ archivedAt: null, createdAt: now }).where(inArray(studySessions.id, ids));
    return true;
  });
  if (ok) await refreshReminder(userId);
  return ok;
}

/** Tick or untick a session on a day it is planned for; only the member's own session. */
export async function setCheck(userId: string, sessionId: string, day: string, done: boolean): Promise<boolean> {
  const [own] = await db.select({ weekday: studySessions.weekday }).from(studySessions).where(and(eq(studySessions.id, sessionId), active(userId)));
  if (!own || own.weekday !== new Date(`${day}T00:00:00Z`).getUTCDay()) return false;
  if (done) await db.insert(studyChecks).values({ sessionId, day, userId }).onConflictDoNothing();
  else await db.delete(studyChecks).where(and(eq(studyChecks.sessionId, sessionId), eq(studyChecks.day, day)));
  return true;
}

export type NewTask = Work & { day: string | null; startMin: number | null; minutes: number; title: string; note: string | null; source?: Task["source"]; movedFrom?: string | null; batch?: string; pos?: number };

export async function addTasks(userId: string, list: NewTask[]): Promise<boolean> {
  if (!list.length) return true;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(studyTasks).where(and(myTasks(userId), isNull(studyTasks.doneAt)));
  if (n + list.length > MAX_TASKS) return false;
  await db.insert(studyTasks).values(list.map((t) => ({ userId, day: t.day, startMin: t.startMin, minutes: t.minutes, title: t.title.slice(0, 200), note: t.note, source: t.source ?? "self", movedFrom: t.movedFrom ?? null, batch: t.batch ?? null, pos: t.pos ?? 0, ...row(t) })));
  await refreshReminder(userId);
  return true;
}

export async function updateTask(userId: string, id: string, t: Partial<NewTask>): Promise<boolean> {
  const { day, startMin, minutes, title, note, activity, subjectId, chapterId, courseId } = t;
  const r = await db.update(studyTasks).set({ day, startMin, minutes, title, note, activity, subjectId, chapterId, courseId }).where(and(eq(studyTasks.id, id), myTasks(userId))).returning({ id: studyTasks.id });
  if (r.length) await refreshReminder(userId);
  return r.length > 0;
}

export async function setTaskDone(userId: string, id: string, done: boolean): Promise<boolean> {
  const r = await db.update(studyTasks).set({ doneAt: done ? new Date() : null, auto: false }).where(and(eq(studyTasks.id, id), myTasks(userId))).returning({ id: studyTasks.id });
  return r.length > 0;
}

/** To the Trash (30 days). */
export async function deleteTask(userId: string, id: string) {
  await db.update(studyTasks).set({ trashedAt: new Date() }).where(and(eq(studyTasks.id, id), myTasks(userId)));
}

export const FOCUS_MIN = 60;
export const FOCUS_MAX = 4 * 3600;
/** A stretch of the focus timer. A day holds at most 16 hours, so a forgotten timer can't fill it. */
export async function addFocus(userId: string, day: string, seconds: number, label: string | null): Promise<boolean> {
  const [{ s }] = await db.select({ s: sql<number>`coalesce(sum(${studyFocus.seconds}), 0)::int` }).from(studyFocus).where(and(eq(studyFocus.userId, userId), eq(studyFocus.day, day)));
  if (Number(s) + seconds > 16 * 3600) return false;
  await db.insert(studyFocus).values({ userId, day, seconds, label });
  return true;
}

/* ------------------------------------------------------------------ Trash */

const DAY = 86_400_000;
/** Sessions and tasks they deleted in the last 30 days. */
export async function trashedPlans(userId: string, now = Date.now()) {
  const since = new Date(now - 30 * DAY);
  const [s, t] = await Promise.all([
    db.select({ id: studySessions.id, title: studySessions.subject, note: studySessions.note, at: studySessions.trashedAt }).from(studySessions).where(and(eq(studySessions.userId, userId), gte(studySessions.trashedAt, since))).orderBy(desc(studySessions.trashedAt)).limit(200),
    db.select({ id: studyTasks.id, title: studyTasks.title, note: studyTasks.note, at: studyTasks.trashedAt }).from(studyTasks).where(and(eq(studyTasks.userId, userId), gte(studyTasks.trashedAt, since))).orderBy(desc(studyTasks.trashedAt)).limit(200),
  ]);
  return [...s, ...t];
}
export async function restorePlan(userId: string, id: string): Promise<boolean> {
  const s = await db.update(studySessions).set({ trashedAt: null, archivedAt: null }).where(and(eq(studySessions.id, id), eq(studySessions.userId, userId), isNotNull(studySessions.trashedAt))).returning({ id: studySessions.id });
  const t = s.length ? s : await db.update(studyTasks).set({ trashedAt: null }).where(and(eq(studyTasks.id, id), eq(studyTasks.userId, userId), isNotNull(studyTasks.trashedAt))).returning({ id: studyTasks.id });
  if (t.length) await refreshReminder(userId);
  return t.length > 0;
}
export async function erasePlan(userId: string, id: string): Promise<boolean> {
  const s = await db.delete(studySessions).where(and(eq(studySessions.id, id), eq(studySessions.userId, userId), isNotNull(studySessions.trashedAt))).returning({ id: studySessions.id });
  const t = s.length ? s : await db.delete(studyTasks).where(and(eq(studyTasks.id, id), eq(studyTasks.userId, userId), isNotNull(studyTasks.trashedAt))).returning({ id: studyTasks.id });
  return t.length > 0;
}
export async function eraseOldPlans(before: Date): Promise<number> {
  const s = await db.delete(studySessions).where(lt(studySessions.trashedAt, before)).returning({ id: studySessions.id });
  const t = await db.delete(studyTasks).where(lt(studyTasks.trashedAt, before)).returning({ id: studyTasks.id });
  return s.length + t.length;
}
