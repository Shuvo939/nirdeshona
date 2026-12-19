import "server-only";

import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { courses, enrollments, examAttempts, exams, questions, tuitionApplications, tutorProfiles, tutorReviews, users } from "@/lib/db/schema";

/*
 * Studio: what a person makes, in one place on the main site (like Udemy's instructor view or
 * Medium's stories). Reads only; the exam, question and course editors open in the admin console.
 * Everything here is "mine": rows the person created, never anyone else's.
 */

export type StudioExam = { id: string; title: string; status: string; mode: string; attempts: number; avgPercent: number | null; updatedAt: Date };
export type StudioCourse = { id: string; slug: string; title: string; status: string; students: number; completed: number };

export async function teachingSummary(userId: string) {
  const [qRows, examRows, courseRows] = await Promise.all([
    db
      .select({ status: questions.status, n: count() })
      .from(questions)
      .where(eq(questions.createdBy, userId))
      .groupBy(questions.status),
    db
      .select({
        id: exams.id,
        title: exams.title,
        status: exams.status,
        mode: exams.mode,
        updatedAt: exams.updatedAt,
        attempts: sql<number>`(select count(*)::int from ${examAttempts} a where a.exam_id = ${exams.id} and a.status in ('submitted','grading','graded'))`,
        avgPercent: sql<number | null>`(select round(avg(case when a.max_score > 0 then a.total_score * 100 / a.max_score end))::int from ${examAttempts} a where a.exam_id = ${exams.id} and a.status = 'graded')`,
      })
      .from(exams)
      .where(and(eq(exams.createdBy, userId), ne(exams.status, "archived")))
      .orderBy(desc(exams.updatedAt))
      .limit(50),
    db
      .select({ id: courses.id, slug: courses.slug, title: courses.title, status: courses.status })
      .from(courses)
      .where(and(sql`(${courses.createdBy} = ${userId} or ${courses.instructorId} = ${userId})`, ne(courses.status, "archived")))
      .orderBy(desc(courses.updatedAt))
      .limit(50),
  ]);

  const ids = courseRows.map((c) => c.id);
  const enrol = ids.length
    ? await db
        .select({ courseId: enrollments.courseId, n: count(), done: sql<number>`count(${enrollments.completedAt})::int` })
        .from(enrollments)
        .where(inArray(enrollments.courseId, ids))
        .groupBy(enrollments.courseId)
    : [];
  const by = new Map(enrol.map((e) => [e.courseId, e]));

  const q = Object.fromEntries(qRows.map((r) => [r.status, Number(r.n)])) as Record<string, number>;
  const examList: StudioExam[] = examRows.map((e) => ({ ...e, attempts: Number(e.attempts) || 0, avgPercent: e.avgPercent == null ? null : Number(e.avgPercent) }));
  const courseList: StudioCourse[] = courseRows.map((c) => ({ ...c, students: Number(by.get(c.id)?.n ?? 0), completed: Number(by.get(c.id)?.done ?? 0) }));
  return {
    questions: {
      total: Object.values(q).reduce((a, b) => a + b, 0),
      live: q.active ?? 0,
      waiting: (q.review ?? 0) + (q.ai_checked ?? 0),
      drafts: q.draft ?? 0,
    },
    exams: examList,
    attempts: examList.reduce((a, e) => a + e.attempts, 0),
    courses: courseList,
    students: courseList.reduce((a, c) => a + c.students, 0),
  };
}

export async function tutoringSummary(userId: string) {
  const [[p], [r], apps] = await Promise.all([
    db.select({ code: tutorProfiles.code, status: tutorProfiles.status, headline: tutorProfiles.headline }).from(tutorProfiles).where(eq(tutorProfiles.userId, userId)),
    db
      .select({ n: count(), avg: sql<number | null>`round(avg(${tutorReviews.rating})::numeric, 1)` })
      .from(tutorReviews)
      .where(and(eq(tutorReviews.tutorId, userId), eq(tutorReviews.status, "visible"))),
    db
      .select({ status: tuitionApplications.status, n: count() })
      .from(tuitionApplications)
      .where(eq(tuitionApplications.tutorId, userId))
      .groupBy(tuitionApplications.status),
  ]);
  const a = Object.fromEntries(apps.map((x) => [x.status, Number(x.n)])) as Record<string, number>;
  return {
    profile: p ?? null,
    reviews: Number(r?.n ?? 0),
    rating: r?.avg == null ? null : Number(r.avg),
    applications: { sent: a.sent ?? 0, shortlisted: a.shortlisted ?? 0, hired: a.hired ?? 0 },
  };
}

/** Levels and subjects for the Studio pickers, in the reader's language (hidden ones left out). */
export async function studioCurriculum(locale: "bn" | "en") {
  const { curriculum } = await import("@/lib/admin/queries");
  const lv = await curriculum();
  return lv
    .filter((l) => !l.hidden)
    .map((l) => ({
      id: l.id,
      name: (locale === "bn" ? l.nameBn : l.nameEn) || l.nameEn || l.nameBn,
      subjects: l.subjects
        .filter((s) => !s.hidden)
        .map((s) => ({
          id: s.id,
          name: (locale === "bn" ? s.nameBn : s.nameEn) || s.nameEn || s.nameBn,
          chapters: s.chapters.filter((c) => !c.hidden).map((c) => ({ id: c.id, label: `${"— ".repeat(c.depth)}${(locale === "bn" ? c.nameBn : c.nameEn) || c.nameBn}` })),
        })),
    }));
}

/** One of my exams for the Studio editor (null when it isn't mine: the page says not found). */
export async function studioExam(user: { id: string; role: import("@/lib/auth/roles").Role; instructorOnly?: boolean }, id: string) {
  const { getExamAdmin } = await import("@/lib/admin/queries");
  const { ownsOrEditor } = await import("@/lib/auth/ownership-rules");
  const data = await getExamAdmin(id);
  if (!data || !ownsOrEditor(user, data.exam.createdBy)) return null;
  return data;
}

/** Attempts on one exam: names and scores only (no e-mail addresses in Studio). */
export async function studioExamResults(examId: string) {
  return db
    .select({ id: examAttempts.id, name: users.name, score: examAttempts.totalScore, max: examAttempts.maxScore, status: examAttempts.status, submittedAt: examAttempts.submittedAt, events: examAttempts.events })
    .from(examAttempts)
    .innerJoin(users, eq(users.id, examAttempts.userId))
    .where(eq(examAttempts.examId, examId))
    .orderBy(desc(examAttempts.totalScore))
    .limit(300);
}

export const STUDIO_TYPES = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "short_answer", "numeric", "matching", "grammar", "written", "comprehension", "creative"] as const;
/** Part types the Studio edits under a passage (components/studio/type-editors STUDIO_PART_TYPES). */
export const STUDIO_PART_TYPES = ["written", "short_answer", "mcq_single", "true_false"] as const;

/** My questions, newest first, with an optional status and text filter. */
export async function myQuestions(userId: string, f: { status?: string; q?: string; page: number }) {
  const per = 30;
  const text = f.q?.trim().slice(0, 100);
  const statusCond =
    f.status === "review" ? sql`${questions.status} in ('review','ai_checked')` : f.status && ["draft", "active", "retired", "rejected"].includes(f.status) ? sql`${questions.status} = ${f.status}` : undefined;
  const rows = await db
    .select({ id: questions.id, type: questions.type, stem: questions.stem, status: questions.status, marks: questions.marks, updatedAt: questions.updatedAt })
    .from(questions)
    .where(and(eq(questions.createdBy, userId), sql`${questions.parentId} is null`, statusCond, text ? sql`${questions.stem} ilike ${`%${text.replace(/[%_\\]/g, (m) => `\\${m}`)}%`}` : undefined))
    .orderBy(desc(questions.updatedAt))
    .limit(per + 1)
    .offset((f.page - 1) * per);
  return { rows: rows.slice(0, per).map((r) => ({ ...r, stem: r.stem.replace(/[#*_>`$]/g, "").slice(0, 220), marks: Number(r.marks) })), hasNext: rows.length > per };
}
