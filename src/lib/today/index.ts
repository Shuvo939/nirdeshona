import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import type { SessionUser } from "@/lib/auth/session";
import { roleAtLeast } from "@/lib/auth/roles";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { db } from "@/lib/db";
import { articles, attemptAnswers, contactMessages, examAttempts, exams, questionOptions, questions, rubrics, sections, tutorProfiles, users, writerApplications } from "@/lib/db/schema";
import { listReportGroups } from "@/lib/reports";

/*
 * Today's work (Dashboard → Today's work): the queues people handle every day, on the main site,
 * so the admin console is only needed for the important, rarer jobs. Each queue shows the oldest
 * few with a total; deciding one brings the next. Who sees what follows the same rules as the
 * actions: graders (teacher and up; instructors their own exams), question review (platform
 * staff), the rest editors and up.
 */

const N = 8;
export type WorkScope = { grade: boolean; questions: boolean; content: boolean };

export function workScope(u: Pick<SessionUser, "role" | "instructorOnly">): WorkScope {
  return { grade: roleAtLeast(u.role, "teacher"), questions: roleAtLeast(u.role, "teacher") && !u.instructorOnly, content: roleAtLeast(u.role, "editor") };
}

/** Written answers waiting for a teacher (instructors: on their own exams). */
async function gradeQueue(u: Pick<SessionUser, "id" | "instructorOnly">) {
  const mine = u.instructorOnly ? eq(exams.createdBy, u.id) : undefined;
  const where = and(eq(attemptAnswers.status, "needs_review"), mine);
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({
        id: attemptAnswers.id,
        response: attemptAnswers.response,
        score: attemptAnswers.score,
        maxScore: attemptAnswers.maxScore,
        feedback: attemptAnswers.feedback,
        stem: questions.stem,
        partLabel: questions.partLabel,
        modelAnswer: sql<string | null>`(select ${rubrics.modelAnswer} from ${rubrics} where ${rubrics.questionId} = ${questions.id} order by ${rubrics.version} desc limit 1)`,
        exam: exams.title,
        student: users.name,
        submittedAt: examAttempts.submittedAt,
      })
      .from(attemptAnswers)
      .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
      .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .innerJoin(users, eq(users.id, examAttempts.userId))
      .where(where)
      .orderBy(asc(examAttempts.submittedAt))
      .limit(N),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(attemptAnswers)
      .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(where),
  ]);
  return { total: Number(n), rows: rows.map((r) => ({ ...r, score: r.score == null ? null : Number(r.score), maxScore: Number(r.maxScore), text: answerText(r.response) })) };
}

function answerText(r: unknown): string {
  if (!r || typeof r !== "object") return "";
  const o = r as { text?: string; blanks?: string[]; value?: string };
  return o.text ?? o.blanks?.join(" · ") ?? o.value ?? "";
}

/** Questions waiting in the bank's review queue, with options and the key. */
async function questionQueue() {
  const where = and(sql`${questions.parentId} is null`, inArray(questions.status, ["ai_checked", "review"]));
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: questions.id, type: questions.type, stem: questions.stem, explanation: questions.explanation, marks: questions.marks }).from(questions).where(where).orderBy(asc(questions.createdAt)).limit(N),
    db.select({ n: sql<number>`count(*)::int` }).from(questions).where(where),
  ]);
  const opts = rows.length ? await db.select({ q: questionOptions.questionId, text: questionOptions.text, ok: questionOptions.isCorrect }).from(questionOptions).where(inArray(questionOptions.questionId, rows.map((r) => r.id))).orderBy(asc(questionOptions.sort)) : [];
  return { total: Number(n), rows: rows.map((r) => ({ ...r, marks: Number(r.marks), options: opts.filter((o) => o.q === r.id).map((o) => ({ text: o.text, ok: o.ok })) })) };
}

/** Blog posts sent for review. */
async function postQueue() {
  const where = and(eq(articles.status, "review"), eq(sections.slug, BLOG_SECTION));
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ id: articles.id, title: articles.title, excerpt: articles.excerpt, body: articles.body, categoryId: articles.categoryId, author: users.name, submittedAt: articles.submittedAt })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(users, eq(users.id, articles.authorId))
      .where(where)
      .orderBy(asc(articles.submittedAt))
      .limit(N),
    db.select({ n: sql<number>`count(*)::int` }).from(articles).innerJoin(sections, eq(sections.id, articles.sectionId)).where(where),
  ]);
  return { total: Number(n), rows };
}

async function writerQueue() {
  const where = eq(writerApplications.status, "pending");
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ id: writerApplications.id, about: writerApplications.about, topics: writerApplications.topics, sampleUrl: writerApplications.sampleUrl, createdAt: writerApplications.createdAt, name: users.name })
      .from(writerApplications)
      .innerJoin(users, eq(users.id, writerApplications.userId))
      .where(where)
      .orderBy(asc(writerApplications.createdAt))
      .limit(N),
    db.select({ n: sql<number>`count(*)::int` }).from(writerApplications).where(where),
  ]);
  return { total: Number(n), rows };
}

async function inboxQueue() {
  const where = eq(contactMessages.status, "new");
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(contactMessages).where(where).orderBy(desc(contactMessages.createdAt)).limit(N),
    db.select({ n: sql<number>`count(*)::int` }).from(contactMessages).where(where),
  ]);
  // No network-address hash leaves the server.
  return { total: Number(n), rows: rows.map((m) => ({ id: m.id, topic: m.topic, name: m.name, email: m.email, message: m.message, pageUrl: m.pageUrl, createdAt: m.createdAt })) };
}

async function tutorQueue() {
  const where = eq(tutorProfiles.status, "pending");
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ userId: tutorProfiles.userId, code: tutorProfiles.code, headline: tutorProfiles.headline, subjects: tutorProfiles.subjects, district: tutorProfiles.district, hasDoc: sql<boolean>`${tutorProfiles.docKey} is not null`, name: users.name, updatedAt: tutorProfiles.updatedAt })
      .from(tutorProfiles)
      .innerJoin(users, eq(users.id, tutorProfiles.userId))
      .where(where)
      .orderBy(asc(tutorProfiles.updatedAt))
      .limit(N),
    db.select({ n: sql<number>`count(*)::int` }).from(tutorProfiles).where(where),
  ]);
  return { total: Number(n), rows };
}

async function reportQueue() {
  const { rows } = await listReportGroups({ status: "open", page: 1 });
  const [{ n }] = await db.execute<{ n: number }>(sql`select count(distinct (target_type, target_id))::int as n from reports where status = 'open'`);
  return { total: Number(n ?? rows.length), rows: rows.slice(0, N) };
}

/** Everything this person handles today, in one round of parallel reads. */
export async function todaysWork(u: Pick<SessionUser, "id" | "role" | "instructorOnly">) {
  const s = workScope(u);
  const none = { total: 0, rows: [] };
  const [grade, qs, posts, writers, reports, inbox, tutors] = await Promise.all([
    s.grade ? gradeQueue(u) : none,
    s.questions ? questionQueue() : none,
    s.content ? postQueue() : none,
    s.content ? writerQueue() : none,
    s.content ? reportQueue() : none,
    s.content ? inboxQueue() : none,
    s.content ? tutorQueue() : none,
  ]);
  return { scope: s, grade, questions: qs, posts, writers, reports, inbox, tutors };
}

/** The number on the "Today's work" link: everything waiting for this person. */
export async function workCount(u: Pick<SessionUser, "id" | "role" | "instructorOnly">): Promise<number> {
  const w = await todaysWork(u);
  return w.grade.total + w.questions.total + w.posts.total + w.writers.total + w.reports.total + w.inbox.total + w.tutors.total;
}
