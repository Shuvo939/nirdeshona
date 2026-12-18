import "server-only";

import { and, count, eq, gte, ne, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { articles, courses, exams, questions } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";

import type { SessionUser } from "./session";

/*
 * Role capacities set by the super admin (Admin → Roles & capacities; settings "roles.*").
 * Instructors (teacher through a member role) follow them; platform staff are never limited.
 * Every function returns an English error for the console (Studio shows its own words) or null.
 */

type Who = Pick<SessionUser, "id" | "instructorOnly">;
export const CAP_ERRORS = {
  exams: "Your role can't build exams.",
  live: "Your role can run practice exams only.",
  maxExams: "You've reached the number of exams your role allows.",
  questions: "Your role can't write questions.",
  questionsPerDay: "You've written today's number of questions your role allows.",
  courses: "Your role can't build courses.",
  publishCourses: "Your role can't publish courses; staff will publish it.",
  maxCourses: "You've reached the number of courses your role allows.",
  postsPerDay: "You've sent today's number of posts your role allows.",
} as const;

const dayStart = () => new Date(Date.now() - 24 * 3600_000);

export async function examCapacity(u: Who, a: { creating: boolean; live: boolean }): Promise<string | null> {
  if (!u.instructorOnly) return null;
  const s = await getSettings();
  if (!s["roles.teacher.exams"]) return CAP_ERRORS.exams;
  if (a.live && !s["roles.teacher.live"]) return CAP_ERRORS.live;
  const max = s["roles.teacher.maxExams"];
  if (a.creating && max > 0) {
    const [{ n }] = await db.select({ n: count() }).from(exams).where(and(eq(exams.createdBy, u.id), ne(exams.status, "archived")));
    if (Number(n) >= max) return CAP_ERRORS.maxExams;
  }
  return null;
}

/** For a question save: an error, or the status to store (review instead of active when publishing needs staff). */
export async function questionCapacity(u: Who, a: { creating: boolean; status: string }): Promise<{ error: string } | { status: string }> {
  if (!u.instructorOnly) return { status: a.status };
  const s = await getSettings();
  if (!s["roles.teacher.questions"]) return { error: CAP_ERRORS.questions };
  const perDay = s["roles.teacher.questionsPerDay"];
  if (a.creating && perDay > 0) {
    const [{ n }] = await db.select({ n: count() }).from(questions).where(and(eq(questions.createdBy, u.id), sql`${questions.parentId} is null`, gte(questions.createdAt, dayStart())));
    if (Number(n) >= perDay) return { error: CAP_ERRORS.questionsPerDay };
  }
  return { status: a.status === "active" && !s["roles.teacher.publishQuestions"] ? "review" : a.status };
}

/** May instructors publish their own questions straight to the bank? */
export async function instructorsPublishQuestions(u: Who) {
  return !u.instructorOnly || !!(await getSettings())["roles.teacher.publishQuestions"];
}

export async function courseCapacity(u: Who, a: { creating: boolean; status: string }): Promise<string | null> {
  if (!u.instructorOnly) return null;
  const s = await getSettings();
  if (!s["roles.teacher.courses"]) return CAP_ERRORS.courses;
  if (a.status === "published" && !s["roles.teacher.publishCourses"]) return CAP_ERRORS.publishCourses;
  const max = s["roles.teacher.maxCourses"];
  if (a.creating && max > 0) {
    const [{ n }] = await db.select({ n: count() }).from(courses).where(and(eq(courses.createdBy, u.id), ne(courses.status, "archived")));
    if (Number(n) >= max) return CAP_ERRORS.maxCourses;
  }
  return null;
}

/** Writers (not editors): posts sent for review in the last 24 hours. */
export async function postCapacity(userId: string, isEditor: boolean): Promise<string | null> {
  if (isEditor) return null;
  const max = (await getSettings())["roles.writer.postsPerDay"];
  if (max <= 0) return null;
  const [{ n }] = await db.select({ n: count() }).from(articles).where(and(eq(articles.authorId, userId), gte(articles.submittedAt, dayStart())));
  return Number(n) >= max ? CAP_ERRORS.postsPerDay : null;
}
