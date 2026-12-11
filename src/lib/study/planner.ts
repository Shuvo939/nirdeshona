import "server-only";

import { and, asc, eq, gt, gte, inArray, lte, sql, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { competitionEntries, examSlotBookings, examSlots, exams, studyChecks, studyPlans, studySessions } from "@/lib/db/schema";

import { dhakaNow, MAX_SESSIONS, sortSessions, weekOf, type RoutineSession } from "./planner-rules";

/*
 * Study planner (Step 12): a member's own goal, weekly routine and ticks, plus an exam routine
 * read from what they already have on the site (booked slots, competitions they entered, and
 * live exams that open soon). Nothing here sends e-mail or push: the .ics file puts reminders on
 * the member's own phone for free.
 */

export type PlannerSession = { id: string; weekday: number; startMin: number; minutes: number; subject: string; note: string | null };
export type PlannerExam = { id: string; slug: string; title: string; startsAt: Date; endsAt: Date; kind: "slot" | "registered" | "open" };

const UPCOMING_DAYS = 30;

export async function getPlan(userId: string) {
  const [plan] = await db.select({ title: studyPlans.title, targetDate: studyPlans.targetDate }).from(studyPlans).where(eq(studyPlans.userId, userId));
  return plan ?? { title: null, targetDate: null };
}

export async function getSessions(userId: string): Promise<PlannerSession[]> {
  const rows = await db
    .select({ id: studySessions.id, weekday: studySessions.weekday, startMin: studySessions.startMin, minutes: studySessions.minutes, subject: studySessions.subject, note: studySessions.note })
    .from(studySessions)
    .where(eq(studySessions.userId, userId))
    .orderBy(asc(studySessions.weekday), asc(studySessions.startMin))
    .limit(MAX_SESSIONS);
  return sortSessions(rows);
}

/** Ticks in the current week (Saturday → Friday, Dhaka): "sessionId|day". */
export async function weekChecks(userId: string, now: Date = new Date()): Promise<string[]> {
  const week = weekOf(dhakaNow(now).day);
  const rows = await db
    .select({ s: studyChecks.sessionId, d: studyChecks.day })
    .from(studyChecks)
    .where(and(eq(studyChecks.userId, userId), gte(studyChecks.day, week[0].day), lte(studyChecks.day, week[6].day)));
  return rows.map((r) => `${r.s}|${r.d}`);
}

/** Days in a row (ending today or yesterday) with at least one session ticked. */
export async function plannerStreak(userId: string, now: Date = new Date()): Promise<number> {
  const rows = await db
    .selectDistinct({ d: studyChecks.day })
    .from(studyChecks)
    .where(and(eq(studyChecks.userId, userId), gte(studyChecks.day, sql`(${dhakaNow(now).day}::date - 400)`)))
    .orderBy(sql`${studyChecks.day} desc`);
  const days = new Set(rows.map((r) => r.d));
  let day = dhakaNow(now).day;
  if (!days.has(day)) day = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  }
  return n;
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

/* ------------------------------------------------------------------ writes (callers check input) */

export async function savePlan(userId: string, title: string | null, targetDate: string | null) {
  await db
    .insert(studyPlans)
    .values({ userId, title, targetDate })
    .onConflictDoUpdate({ target: studyPlans.userId, set: { title, targetDate, updatedAt: new Date() } });
}

export async function sessionCount(userId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(studySessions).where(eq(studySessions.userId, userId));
  return r?.n ?? 0;
}

export async function addSession(userId: string, s: RoutineSession & { note: string | null }) {
  await db.insert(studySessions).values({ userId, ...s });
}

export async function updateSession(userId: string, id: string, s: RoutineSession & { note: string | null }): Promise<boolean> {
  const r = await db
    .update(studySessions)
    .set(s)
    .where(and(eq(studySessions.id, id), eq(studySessions.userId, userId)))
    .returning({ id: studySessions.id });
  return r.length > 0;
}

export async function deleteSession(userId: string, id: string) {
  await db.delete(studySessions).where(and(eq(studySessions.id, id), eq(studySessions.userId, userId)));
}

/** Replace the whole routine (auto-fill). Ticks of removed sessions go with them. */
export async function replaceRoutine(userId: string, list: RoutineSession[]) {
  await db.transaction(async (tx) => {
    await tx.delete(studySessions).where(eq(studySessions.userId, userId));
    if (list.length) await tx.insert(studySessions).values(list.map((s) => ({ userId, ...s })));
  });
}

/** Tick or untick a session on a day it is planned for; only the member's own session. */
export async function setCheck(userId: string, sessionId: string, day: string, done: boolean): Promise<boolean> {
  const [own] = await db.select({ weekday: studySessions.weekday }).from(studySessions).where(and(eq(studySessions.id, sessionId), eq(studySessions.userId, userId)));
  if (!own || own.weekday !== new Date(`${day}T00:00:00Z`).getUTCDay()) return false;
  if (done) await db.insert(studyChecks).values({ sessionId, day, userId }).onConflictDoNothing();
  else await db.delete(studyChecks).where(and(eq(studyChecks.sessionId, sessionId), eq(studyChecks.day, day)));
  return true;
}
