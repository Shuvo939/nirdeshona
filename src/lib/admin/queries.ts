import "server-only";

import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  answerKeys,
  articles,
  attemptAnswers,
  auditLog,
  categories,
  chapters,
  commentReports,
  comments,
  contactMessages,
  courseLessons,
  courseModules,
  courseReviews,
  courses,
  enrollments,
  documents,
  exerciseAttempts,
  exercises,
  examAttempts,
  examQuestions,
  exams,
  gradingResults,
  levels,
  questionOptions,
  questions,
  quotes,
  rubrics,
  sections,
  subjects,
  users,
} from "@/lib/db/schema";

/* Admin read queries. Lists are paged (PAGE rows) and fetch one extra row to know if there's a next page. */

export const PAGE = 30;
const like = (q?: string) => `%${(q ?? "").replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
function paged<T>(rows: T[]) {
  return { rows: rows.slice(0, PAGE), hasNext: rows.length > PAGE };
}

export async function sectionsWithCategories() {
  const [secs, cats] = await Promise.all([
    db.select().from(sections).orderBy(asc(sections.sort)),
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.nameEn)),
  ]);
  return secs.map((s) => ({ ...s, categories: cats.filter((c) => c.sectionId === s.id) }));
}

export async function listArticlesAdmin(f: { sectionId?: string; status?: string; locale?: string; q?: string; page: number }) {
  const where: SQL[] = [];
  if (f.sectionId) where.push(eq(articles.sectionId, f.sectionId));
  if (f.status) where.push(eq(articles.status, f.status as "draft"));
  if (f.locale) where.push(eq(articles.locale, f.locale));
  if (f.q) where.push(or(ilike(articles.title, like(f.q)), ilike(articles.slug, like(f.q)))!);
  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      locale: articles.locale,
      status: articles.status,
      views: articles.views,
      updatedAt: articles.updatedAt,
      sectionSlug: sections.slug,
      sectionName: sections.nameEn,
      categorySlug: categories.slug,
      categoryName: categories.nameEn,
      author: users.name,
      expertReview: sections.requiresExpertReview,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(articles.updatedAt))
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  return paged(rows);
}

export async function getArticleAdmin(id: string) {
  const [row] = await db.select().from(articles).where(eq(articles.id, id));
  return row ?? null;
}

export async function listDocumentsAdmin(q: string | undefined, page: number) {
  const rows = await db
    .select({ doc: documents, categoryName: categories.nameEn })
    .from(documents)
    .leftJoin(categories, eq(categories.id, documents.categoryId))
    .where(q ? or(ilike(documents.titleBn, like(q)), ilike(documents.titleEn, like(q))) : undefined)
    .orderBy(desc(documents.updatedAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function getDocumentAdmin(id: string) {
  const [row] = await db.select().from(documents).where(eq(documents.id, id));
  return row ?? null;
}

export async function listQuotesAdmin(q: string | undefined, page: number) {
  const rows = await db
    .select()
    .from(quotes)
    .where(q ? or(ilike(quotes.text, like(q)), ilike(quotes.author, like(q))) : undefined)
    .orderBy(desc(quotes.createdAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

/* ------------------------------------------------------------------ curriculum + questions */

export async function curriculum() {
  const [lv, sb, ch] = await Promise.all([
    db.select().from(levels).orderBy(asc(levels.sort)),
    db.select().from(subjects).orderBy(asc(subjects.sort)),
    db.select().from(chapters).orderBy(asc(chapters.sort)),
  ]);
  return lv.map((l) => ({
    ...l,
    subjects: sb.filter((s) => s.levelId === l.id).map((s) => ({ ...s, chapters: ch.filter((c) => c.subjectId === s.id) })),
  }));
}

export async function listQuestionsAdmin(f: { levelId?: string; subjectId?: string; type?: string; status?: string; q?: string; page: number; topLevelOnly?: boolean }) {
  const where: SQL[] = [];
  if (f.topLevelOnly ?? true) where.push(sql`${questions.parentId} is null`);
  if (f.levelId) where.push(eq(questions.levelId, f.levelId));
  if (f.subjectId) where.push(eq(questions.subjectId, f.subjectId));
  if (f.type) where.push(eq(questions.type, f.type as "mcq_single"));
  if (f.status) where.push(eq(questions.status, f.status as "active"));
  if (f.q) where.push(ilike(questions.stem, like(f.q)));
  const rows = await db
    .select({
      id: questions.id,
      type: questions.type,
      evaluation: questions.evaluation,
      stem: questions.stem,
      marks: questions.marks,
      status: questions.status,
      difficulty: questions.difficulty,
      updatedAt: questions.updatedAt,
      level: levels.nameEn,
      subject: subjects.nameEn,
      parts: sql<number>`(select count(*)::int from ${questions} c where c.parent_id = ${questions.id})`,
      totalMarks: sql<number>`coalesce((select sum(c.marks)::float from ${questions} c where c.parent_id = ${questions.id}), ${questions.marks}::float)`,
    })
    .from(questions)
    .leftJoin(levels, eq(levels.id, questions.levelId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(questions.updatedAt))
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  return paged(rows);
}

/** A question with its options, key, latest rubric and (for stimulus questions) its parts. */
export async function getQuestionFull(id: string) {
  const [q] = await db.select().from(questions).where(eq(questions.id, id));
  if (!q) return null;
  const parts = await db.select().from(questions).where(eq(questions.parentId, id)).orderBy(asc(questions.sort));
  const ids = [q.id, ...parts.map((p) => p.id)];
  const [opts, keys, rubs] = await Promise.all([
    db.select().from(questionOptions).where(inArray(questionOptions.questionId, ids)).orderBy(asc(questionOptions.sort)),
    db.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)),
    db.select().from(rubrics).where(inArray(rubrics.questionId, ids)).orderBy(desc(rubrics.version)),
  ]);
  const withExtras = (x: typeof q) => ({
    ...x,
    options: opts.filter((o) => o.questionId === x.id),
    key: keys.find((k) => k.questionId === x.id) ?? null,
    rubric: rubs.find((r) => r.questionId === x.id) ?? null,
    rubricVersions: rubs.filter((r) => r.questionId === x.id).length,
  });
  const usedIn = await db
    .select({ id: exams.id, title: exams.title })
    .from(examQuestions)
    .innerJoin(exams, eq(exams.id, examQuestions.examId))
    .where(eq(examQuestions.questionId, id));
  return { ...withExtras(q), parts: parts.map(withExtras), usedIn };
}

/* ------------------------------------------------------------------ exams */

export async function listExamsAdmin(page: number) {
  const rows = await db
    .select({
      exam: exams,
      level: levels.nameEn,
      subject: subjects.nameEn,
      questionCount: sql<number>`(select count(*)::int from ${examQuestions} where ${examQuestions.examId} = ${exams.id})`,
      attempts: sql<number>`(select count(*)::int from ${examAttempts} where ${examAttempts.examId} = ${exams.id})`,
    })
    .from(exams)
    .leftJoin(levels, eq(levels.id, exams.levelId))
    .leftJoin(subjects, eq(subjects.id, exams.subjectId))
    .where(eq(exams.custom, false))
    .orderBy(desc(exams.updatedAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function getExamAdmin(id: string) {
  const [exam] = await db.select().from(exams).where(eq(exams.id, id));
  if (!exam) return null;
  const items = await db
    .select({ questionId: examQuestions.questionId, sort: examQuestions.sort, marksOverride: examQuestions.marksOverride, type: questions.type, stem: questions.stem, marks: questions.marks, status: questions.status })
    .from(examQuestions)
    .innerJoin(questions, eq(questions.id, examQuestions.questionId))
    .where(eq(examQuestions.examId, id))
    .orderBy(asc(examQuestions.sort));
  const [stats] = await db
    .select({
      attempts: count(),
      avg: sql<number | null>`avg(${examAttempts.totalScore})::float`,
      graded: sql<number>`count(*) filter (where ${examAttempts.status} = 'graded')::int`,
    })
    .from(examAttempts)
    .where(eq(examAttempts.examId, id));
  return { exam, items, stats };
}

export async function examResults(examId: string) {
  return db
    .select({ attempt: examAttempts, name: users.name, email: users.email })
    .from(examAttempts)
    .innerJoin(users, eq(users.id, examAttempts.userId))
    .where(eq(examAttempts.examId, examId))
    .orderBy(desc(examAttempts.totalScore))
    .limit(500);
}

/* ------------------------------------------------------------------ review queue */

export async function reviewQueue(page: number, status: "needs_review" | "graded" = "needs_review") {
  const rows = await db
    .select({
      answer: attemptAnswers,
      stem: questions.stem,
      type: questions.type,
      partLabel: questions.partLabel,
      examTitle: exams.title,
      student: users.name,
      submittedAt: examAttempts.submittedAt,
      aiScore: sql<number | null>`(select ${gradingResults.score}::float from ${gradingResults} where ${gradingResults.answerId} = ${attemptAnswers.id} order by ${gradingResults.createdAt} desc limit 1)`,
      aiConfidence: sql<number | null>`(select ${gradingResults.confidence}::float from ${gradingResults} where ${gradingResults.answerId} = ${attemptAnswers.id} order by ${gradingResults.createdAt} desc limit 1)`,
    })
    .from(attemptAnswers)
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(users, eq(users.id, examAttempts.userId))
    .where(status === "needs_review" ? eq(attemptAnswers.status, "needs_review") : and(eq(attemptAnswers.status, "graded"), eq(attemptAnswers.gradedBy, "ai")))
    .orderBy(asc(examAttempts.submittedAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function getAnswerForReview(answerId: string) {
  const [row] = await db
    .select({ answer: attemptAnswers, question: questions, examTitle: exams.title, student: users.name, attemptId: examAttempts.id })
    .from(attemptAnswers)
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(users, eq(users.id, examAttempts.userId))
    .where(eq(attemptAnswers.id, answerId));
  if (!row) return null;
  const [parent] = row.question.parentId ? await db.select({ stem: questions.stem }).from(questions).where(eq(questions.id, row.question.parentId)) : [];
  const [rubric] = await db.select().from(rubrics).where(eq(rubrics.questionId, row.question.id)).orderBy(desc(rubrics.version)).limit(1);
  const results = await db.select().from(gradingResults).where(eq(gradingResults.answerId, answerId)).orderBy(desc(gradingResults.createdAt));
  return { ...row, parentStem: parent?.stem ?? null, rubric: rubric ?? null, results };
}

/* ------------------------------------------------------------------ users + activity */

export async function listUsersAdmin(q: string | undefined, role: string | undefined, page: number) {
  const where: SQL[] = [];
  if (q) where.push(or(ilike(users.name, like(q)), ilike(users.email, like(q)))!);
  if (role) where.push(eq(users.role, role as "student"));
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, banned: users.banned, emailVerified: users.emailVerified, createdAt: users.createdAt, lastSignInAt: users.lastSignInAt })
    .from(users)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function listActivity(page: number, action?: string) {
  const rows = await db
    .select({ log: auditLog, actor: users.name })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.actorId))
    .where(action ? ilike(auditLog.action, like(action)) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function listMessages(status: string | undefined, page: number) {
  const st = status === "read" || status === "archived" ? status : status === "all" ? undefined : "new";
  const rows = await db
    .select()
    .from(contactMessages)
    .where(st ? eq(contactMessages.status, st) : undefined)
    .orderBy(desc(contactMessages.createdAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

export async function countNewMessages() {
  const [{ n }] = await db.select({ n: count() }).from(contactMessages).where(eq(contactMessages.status, "new"));
  return n;
}

/** Comments for the moderation hub; "reported" lists comments with open reports, most reported first. */
export async function listCommentsAdmin(status: string | undefined, q: string | undefined, page: number) {
  const reported = status === "reported";
  const st = status === "hidden" || status === "deleted" ? status : status === "all" || reported ? undefined : "visible";
  const where: SQL[] = [];
  if (st) where.push(eq(comments.status, st));
  if (q) where.push(ilike(comments.body, like(q)));
  const reports = db
    .select({
      commentId: commentReports.commentId,
      n: sql<number>`count(*)::int`.as("n"),
      reasons: sql<string[]>`array_agg(distinct ${commentReports.reason})`.as("reasons"),
    })
    .from(commentReports)
    .where(eq(commentReports.resolved, false))
    .groupBy(commentReports.commentId)
    .as("reports");
  const base = db
    .select({
      c: comments,
      author: users.name,
      email: users.email,
      title: sql<string | null>`coalesce(${articles.title}, ${courseLessons.title})`,
      slug: articles.slug,
      section: sections.slug,
      category: categories.slug,
      courseSlug: courses.slug,
      reports: sql<number>`coalesce(${reports.n}, 0)`,
      reasons: reports.reasons,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .leftJoin(articles, eq(articles.id, comments.articleId))
    .leftJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
    .leftJoin(courses, eq(courses.id, courseLessons.courseId));
  const rows = await (reported ? base.innerJoin(reports, eq(reports.commentId, comments.id)) : base.leftJoin(reports, eq(reports.commentId, comments.id)))
    .where(where.length ? and(...where) : undefined)
    .orderBy(...(reported ? [desc(reports.n), desc(comments.createdAt)] : [desc(comments.createdAt)]))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return paged(rows);
}

/* ------------------------------------------------------------------ courses (teacher+) */

export async function listCoursesAdmin(q: string | undefined, page: number) {
  const rows = await db
    .select({
      course: courses,
      lessons: sql<number>`(select count(*)::int from course_lessons l where l.course_id = ${courses.id})`,
      students: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id})`,
      finished: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id} and e.completed_at is not null)`,
    })
    .from(courses)
    .where(q ? or(ilike(courses.title, `%${q}%`), ilike(courses.slug, `%${q}%`)) : undefined)
    .orderBy(desc(courses.updatedAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  return { rows: rows.slice(0, PAGE), hasNext: rows.length > PAGE };
}

export async function getCourseAdmin(id: string) {
  const [course] = await db.select().from(courses).where(eq(courses.id, id));
  if (!course) return null;
  const [mods, lessons, [stats], reviews] = await Promise.all([
    db.select().from(courseModules).where(eq(courseModules.courseId, id)).orderBy(asc(courseModules.sort), asc(courseModules.title)),
    db
      .select({
        id: courseLessons.id,
        moduleId: courseLessons.moduleId,
        title: courseLessons.title,
        kind: courseLessons.kind,
        minutes: courseLessons.minutes,
        preview: courseLessons.preview,
        sort: courseLessons.sort,
        examId: courseLessons.examId,
        done: sql<number>`(select count(*)::int from lesson_progress p where p.lesson_id = ${courseLessons.id})`,
      })
      .from(courseLessons)
      .where(eq(courseLessons.courseId, id))
      .orderBy(asc(courseLessons.sort)),
    db
      .select({ students: count(), finished: sql<number>`count(${enrollments.completedAt})::int` })
      .from(enrollments)
      .where(eq(enrollments.courseId, id)),
    db
      .select({ review: courseReviews, name: users.name })
      .from(courseReviews)
      .innerJoin(users, eq(users.id, courseReviews.userId))
      .where(eq(courseReviews.courseId, id))
      .orderBy(desc(courseReviews.updatedAt))
      .limit(50),
  ]);
  return {
    course,
    modules: mods.map((m) => ({ ...m, lessons: lessons.filter((l) => l.moduleId === m.id) })),
    students: stats?.students ?? 0,
    finished: stats?.finished ?? 0,
    reviews,
  };
}

export async function getLessonAdmin(id: string) {
  const [row] = await db.select().from(courseLessons).where(eq(courseLessons.id, id));
  return row ?? null;
}

/** Exams a quiz lesson can point to (published, not students' custom quizzes). */
export async function quizExamOptions() {
  return db
    .select({ id: exams.id, title: exams.title, status: exams.status })
    .from(exams)
    .where(eq(exams.custom, false))
    .orderBy(asc(exams.title))
    .limit(500);
}

/* ------------------------------------------------------------------ exercises */

export async function listExercisesAdmin(f: { q?: string; kind?: string; status?: string; page: number }) {
  const where: SQL[] = [];
  if (f.q) where.push(or(ilike(exercises.title, like(f.q)), ilike(exercises.slug, like(f.q)))!);
  if (f.kind) where.push(eq(exercises.kind, f.kind as never));
  if (f.status) where.push(eq(exercises.status, f.status as never));
  const attempts = db
    .select({ exerciseId: exerciseAttempts.exerciseId, n: count().as("n") })
    .from(exerciseAttempts)
    .groupBy(exerciseAttempts.exerciseId)
    .as("a");
  const rows = await db
    .select({
      id: exercises.id,
      slug: exercises.slug,
      title: exercises.title,
      kind: exercises.kind,
      status: exercises.status,
      settings: exercises.settings,
      updatedAt: exercises.updatedAt,
      attempts: sql<number>`coalesce(${attempts.n}, 0)::int`,
    })
    .from(exercises)
    .leftJoin(attempts, eq(attempts.exerciseId, exercises.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(exercises.updatedAt))
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  return paged(rows);
}

export async function getExerciseAdmin(id: string) {
  const [row] = await db.select().from(exercises).where(eq(exercises.id, id));
  return row ?? null;
}

/** For the Markdown editor's "insert exercise" picker. */
export async function searchExercises(q: string) {
  return db
    .select({ slug: exercises.slug, title: exercises.title, kind: exercises.kind, status: exercises.status })
    .from(exercises)
    .where(and(ne(exercises.status, "archived"), q ? or(ilike(exercises.title, like(q)), ilike(exercises.slug, like(q))) : undefined))
    .orderBy(desc(exercises.updatedAt))
    .limit(20);
}

/** Articles waiting for a decision (expert review or editor), oldest first. */
export async function articlesAwaitingReview(limit = 10) {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      locale: articles.locale,
      updatedAt: articles.updatedAt,
      sectionName: sections.nameEn,
      expertReview: sections.requiresExpertReview,
      author: users.name,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(eq(articles.status, "review"))
    .orderBy(asc(articles.updatedAt))
    .limit(limit);
}
