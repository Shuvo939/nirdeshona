import "server-only";

import { and, asc, count, desc, eq, getTableColumns, ilike, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";

import { buildTree, flatten } from "@/lib/syllabus/rules";
import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { withoutCriteria } from "@/lib/exam/criteria-guard";
import {
  answerKeys,
  articles,
  attemptAnswers,
  auditLog,
  categories,
  chapters,
  reports,
  comments,
  contactMessages,
  courseLessons,
  courseModules,
  courseGrants,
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
  rubrics,
  sections,
  subjects,
  jobApplications,
  users,
  writerApplications,
} from "@/lib/db/schema";

/* Admin read queries. Lists are paged (PAGE rows) and say how many pages there are (lib/db/paged). */

export const PAGE = 30;
const like = (q?: string) => `%${(q ?? "").replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

export async function sectionsWithCategories() {
  const [secs, cats] = await Promise.all([
    db.select().from(sections).orderBy(asc(sections.sort)),
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.nameEn)),
  ]);
  return secs.map((s) => {
    const own = cats.filter((c) => c.sectionId === s.id);
    // Each top category followed by its sub-categories.
    const ordered = own.filter((c) => !c.parentId).flatMap((p) => [p, ...own.filter((c) => c.parentId === p.id)]);
    return { ...s, categories: [...ordered, ...own.filter((c) => c.parentId && !own.some((p) => p.id === c.parentId))] };
  });
}

export async function listArticlesAdmin(f: { sectionId?: string; status?: string; locale?: string; q?: string; page: number }) {
  // Binned articles live in Admin → Trash, not here.
  const where: SQL[] = [isNull(articles.trashedAt)];
  if (f.sectionId) where.push(eq(articles.sectionId, f.sectionId));
  if (f.status) where.push(eq(articles.status, f.status as "draft"));
  if (f.locale) where.push(eq(articles.locale, f.locale));
  if (f.q) where.push(or(ilike(articles.title, like(f.q)), ilike(articles.slug, like(f.q)))!);
  const rows = await db
    .select({
      total: totalRows,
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
      expertReview: sql<boolean>`(${sections.requiresExpertReview} or ${categories.expertReview} is not null)`,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(articles.updatedAt))
    .limit(PAGE)
    .offset((f.page - 1) * PAGE);
  return paged(rows, f.page, PAGE);
}

export async function getArticleAdmin(id: string) {
  const [row] = await db.select().from(articles).where(eq(articles.id, id));
  return row ?? null;
}

/**
 * Every language version of an article's post, drafts included (the admin language tabs), and the
 * original's text when `a` is a translation (shown beside it for checking).
 */
export async function articleVersionsAdmin(a: { id: string; postId: string | null; translationOf: string | null }) {
  const root = a.translationOf ?? a.id;
  const versions = await db
    .select({ id: articles.id, locale: articles.locale, title: articles.title, status: articles.status, translationStatus: articles.translationStatus, translationOf: articles.translationOf })
    .from(articles)
    .where(or(a.postId ? eq(articles.postId, a.postId) : undefined, eq(articles.id, root), eq(articles.translationOf, root)));
  const original = a.translationOf
    ? ((await db.select({ id: articles.id, locale: articles.locale, title: articles.title, excerpt: articles.excerpt, body: articles.body }).from(articles).where(eq(articles.id, a.translationOf)))[0] ?? null)
    : null;
  return { versions, original };
}

export async function listDocumentsAdmin(q: string | undefined, page: number) {
  const rows = await db
    .select({ total: totalRows, doc: documents, categoryName: categories.nameEn })
    .from(documents)
    .leftJoin(categories, eq(categories.id, documents.categoryId))
    .where(and(isNull(documents.trashedAt), q ? or(ilike(documents.titleBn, like(q)), ilike(documents.titleEn, like(q))) : undefined))
    .orderBy(desc(documents.updatedAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
}

export async function getDocumentAdmin(id: string) {
  const [row] = await db.select().from(documents).where(eq(documents.id, id));
  return row ?? null;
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
    subjects: sb
      .filter((s) => s.levelId === l.id)
      .map((s) => ({
        ...s,
        // tree order, with an indented label for pickers ("— — Topic")
        chapters: flatten(buildTree(ch.filter((c) => c.subjectId === s.id))).map((c) => ({
          id: c.id, subjectId: c.subjectId, parentId: c.parentId, kind: c.kind, path: c.path, nameBn: c.nameBn, nameEn: c.nameEn, sort: c.sort, hidden: c.hidden, depth: c.depth,
          label: `${"— ".repeat(c.depth)}${c.nameBn}${c.hidden ? " (hidden)" : ""}`,
        })),
      })),
  }));
}

export async function listQuestionsAdmin(f: { levelId?: string; subjectId?: string; type?: string; status?: string; q?: string; job?: string; page: number; topLevelOnly?: boolean }) {
  const where: SQL[] = [];
  if (f.topLevelOnly ?? true) where.push(sql`${questions.parentId} is null`);
  if (f.levelId) where.push(eq(questions.levelId, f.levelId));
  if (f.subjectId) where.push(eq(questions.subjectId, f.subjectId));
  if (f.type) where.push(eq(questions.type, f.type as "mcq_single"));
  const openReports = sql`(select count(*)::int from reports r where r.target_type = 'question' and r.target_id = ${questions.id}::text and r.status in ('open', 'reviewing'))`;
  // "reported": questions readers have flagged (any status).
  if (f.status === "reported") where.push(sql`${openReports} > 0`);
  // Live questions the AI marks without usable criteria (a stimulus itself never counts).
  else if (f.status === "no_criteria") where.push(eq(questions.status, "active"), withoutCriteria);
  // "all": with the retired ones too; without a choice they stay out (earlier versions of exams that were renewed).
  else if (f.status && f.status !== "all") where.push(eq(questions.status, f.status as "active"));
  else if (!f.status && !f.q && !f.job) where.push(ne(questions.status, "retired"));
  if (f.q) where.push(ilike(questions.stem, like(f.q)));
  // Questions one AI factory job made.
  if (f.job && /^[0-9a-f-]{36}$/i.test(f.job)) where.push(sql`exists (select 1 from question_ai_meta m where m.question_id = ${questions.id} and m.job_id = ${f.job}::uuid)`);
  const rows = await db
    .select({
      total: totalRows,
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
      reports: sql<number>`${openReports}`,
      pastPaper: sql<boolean>`exists (select 1 from question_sources s where s.question_id = ${questions.id} and s.kind = 'past_paper' and s.verified_at is not null)`,
      totalMarks: sql<number>`coalesce((select sum(c.marks)::float from ${questions} c where c.parent_id = ${questions.id}), ${questions.marks}::float)`,
    })
    .from(questions)
    .leftJoin(levels, eq(levels.id, questions.levelId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(questions.updatedAt))
    .limit(PAGE)
    .offset((f.page - 1) * PAGE);
  return paged(rows, f.page, PAGE);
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

/** An exam that a newer version of the same pack replaced (lib/packs/write.ts keeps it under this slug). The newer one is open at the old address. */
const replacedExam = sql`(${exams.status} = 'archived' and ${exams.slug} ~ '-old-[0-9a-z]+$')`;

/** How many exams there are, and how many earlier versions are kept beside them. */
export async function examCounts() {
  const [n] = await db
    .select({ now: sql<number>`count(*) filter (where not ${replacedExam})::int`, earlier: sql<number>`count(*) filter (where ${replacedExam})::int` })
    .from(exams)
    .where(eq(exams.custom, false));
  return { now: n?.now ?? 0, earlier: n?.earlier ?? 0 };
}

export async function listExamsAdmin(page: number, q?: string, earlier = false) {
  const rows = await db
    .select({
      total: totalRows,
      exam: exams,
      level: levels.nameEn,
      subject: subjects.nameEn,
      questionCount: sql<number>`(select count(*)::int from ${examQuestions} where ${examQuestions.examId} = ${exams.id})`,
      attempts: sql<number>`(select count(*)::int from ${examAttempts} where ${examAttempts.examId} = ${exams.id})`,
    })
    .from(exams)
    .leftJoin(levels, eq(levels.id, exams.levelId))
    .leftJoin(subjects, eq(subjects.id, exams.subjectId))
    .where(and(eq(exams.custom, false), earlier ? replacedExam : sql`not ${replacedExam}`, q ? or(ilike(exams.title, like(q)), ilike(exams.slug, like(q))) : undefined))
    .orderBy(desc(exams.updatedAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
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
      avg: sql<number | null>`avg(${examAttempts.totalScore}) filter (where not ${examAttempts.ownAi})::float`,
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
      total: totalRows,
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
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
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
    .select({ total: totalRows, id: users.id, name: users.name, email: users.email, role: users.role, banned: users.banned, emailVerified: users.emailVerified, createdAt: users.createdAt, lastSignInAt: users.lastSignInAt })
    .from(users)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
}

/** One account by exact e-mail (case-insensitive), for the site switch's allow list. */
export async function findUserByEmail(email: string) {
  const [row] = await db.select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(users).where(ilike(users.email, email.trim())).limit(1);
  return row ?? null;
}

export async function listActivity(page: number, action?: string) {
  const rows = await db
    .select({ total: totalRows, log: auditLog, actor: users.name })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.actorId))
    .where(action ? ilike(auditLog.action, like(action)) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
}

export async function listMessages(status: string | undefined, page: number) {
  const st = status === "read" || status === "archived" ? status : status === "all" ? undefined : "new";
  const rows = await db
    .select({ ...getTableColumns(contactMessages), total: totalRows })
    .from(contactMessages)
    .where(st ? eq(contactMessages.status, st) : undefined)
    .orderBy(desc(contactMessages.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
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
  const open = db
    .select({
      commentId: sql<string>`${reports.targetId}::uuid`.as("comment_id"),
      n: sql<number>`count(*)::int`.as("n"),
      reasons: sql<string[]>`array_agg(distinct ${reports.reason})`.as("reasons"),
    })
    .from(reports)
    .where(and(eq(reports.targetType, "comment"), inArray(reports.status, ["open", "reviewing"])))
    .groupBy(reports.targetId)
    .as("open_reports");
  const base = db
    .select({
      total: totalRows,
      c: comments,
      author: users.name,
      email: users.email,
      title: sql<string | null>`coalesce(${articles.title}, ${courseLessons.title}, ${courses.title})`,
      builtin: courses.builtin,
      slug: articles.slug,
      section: sections.slug,
      category: categories.slug,
      courseSlug: courses.slug,
      reports: sql<number>`coalesce(${open.n}, 0)`,
      reasons: open.reasons,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .leftJoin(articles, eq(articles.id, comments.articleId))
    .leftJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
    .leftJoin(courses, eq(courses.id, sql`coalesce(${comments.courseId}, ${courseLessons.courseId})`));
  const rows = await (reported ? base.innerJoin(open, eq(open.commentId, comments.id)) : base.leftJoin(open, eq(open.commentId, comments.id)))
    .where(where.length ? and(...where) : undefined)
    .orderBy(...(reported ? [desc(open.n), desc(comments.createdAt)] : [desc(comments.createdAt)]))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
}

/* ------------------------------------------------------------------ courses (teacher+) */

export async function listCoursesAdmin(q: string | undefined, page: number) {
  const rows = await db
    .select({
      total: totalRows,
      course: courses,
      lessons: sql<number>`(select count(*)::int from course_lessons l where l.course_id = ${courses.id})`,
      students: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id})`,
      finished: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id} and e.completed_at is not null)`,
    })
    .from(courses)
    .where(q ? or(ilike(courses.title, `%${q}%`), ilike(courses.slug, `%${q}%`)) : undefined)
    .orderBy(desc(courses.updatedAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return paged(rows, page, PAGE);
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
        pro: courseLessons.pro,
        videoUrl: courseLessons.videoUrl,
        builtinKey: courseLessons.builtinKey,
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
      .where(and(eq(courseReviews.courseId, id), isNull(courseReviews.deletedAt)))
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
      total: totalRows,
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
    .limit(PAGE)
    .offset((f.page - 1) * PAGE);
  return paged(rows, f.page, PAGE);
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
      expertReview: sql<boolean>`(${sections.requiresExpertReview} or ${categories.expertReview} is not null)`,
      author: users.name,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(eq(articles.status, "review"))
    .orderBy(asc(articles.updatedAt))
    .limit(limit);
}

/* ------------------------------------------------------------------ overview (dashboard) */

/** Day buckets (Asia/Dhaka) for the last `days` days, oldest first. */
function dayKeys(days: number) {
  const base = Date.now() + 6 * 3600_000;
  return Array.from({ length: days }, (_, i) => new Date(base - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

async function perDay(table: "users" | "exam_attempts" | "comments", column: string, days: number) {
  const rows = await db.execute<{ d: string; n: number }>(
    sql`select to_char(${sql.raw(`"${column}"`)} at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as d, count(*)::int as n
        from ${sql.raw(`"${table}"`)}
        where ${sql.raw(`"${column}"`)} > now() - (${days} || ' days')::interval
        group by 1`,
  );
  const map = new Map((rows as unknown as { d: string; n: number }[]).map((r) => [r.d, Number(r.n)]));
  return dayKeys(days).map((d) => ({ d, n: map.get(d) ?? 0 }));
}

/** Numbers, trends and recent lists for the admin home. */
export async function adminOverview() {
  const n = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
  const week = sql`now() - interval '7 days'`;
  const [
    usersTotal,
    usersWeek,
    published,
    drafts,
    attemptsWeek,
    commentsWeek,
    enrolled,
    coursesLive,
    signups,
    attemptsDaily,
    commentsDaily,
    recentUsers,
    recentComments,
    topArticles,
    recentActivity,
    roles,
  ] = await Promise.all([
    n(db.select({ value: count() }).from(users)),
    n(db.select({ value: count() }).from(users).where(sql`${users.createdAt} > ${week}`)),
    n(db.select({ value: count() }).from(articles).where(eq(articles.status, "published"))),
    n(db.select({ value: count() }).from(articles).where(ne(articles.status, "published"))),
    n(db.select({ value: count() }).from(examAttempts).where(sql`${examAttempts.startedAt} > ${week}`)),
    n(db.select({ value: count() }).from(comments).where(sql`${comments.createdAt} > ${week}`)),
    n(db.select({ value: count() }).from(enrollments)),
    n(db.select({ value: count() }).from(courses).where(eq(courses.status, "published"))),
    perDay("users", "created_at", 14),
    perDay("exam_attempts", "started_at", 14),
    perDay("comments", "created_at", 14),
    db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(6),
    db
      .select({ id: comments.id, body: comments.body, status: comments.status, createdAt: comments.createdAt, author: users.name, title: sql<string | null>`coalesce(${articles.title}, ${courseLessons.title})` })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .leftJoin(articles, eq(articles.id, comments.articleId))
      .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
      .orderBy(desc(comments.createdAt))
      .limit(6),
    db
      .select({ id: articles.id, title: articles.title, views: articles.views, locale: articles.locale })
      .from(articles)
      .where(eq(articles.status, "published"))
      .orderBy(desc(articles.views))
      .limit(6),
    db
      .select({ id: auditLog.id, action: auditLog.action, targetType: auditLog.targetType, createdAt: auditLog.createdAt, actor: users.name })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .orderBy(desc(auditLog.createdAt))
      .limit(8),
    db.select({ role: users.role, n: count() }).from(users).groupBy(users.role),
  ]);
  return {
    usersTotal,
    usersWeek,
    published,
    drafts,
    attemptsWeek,
    commentsWeek,
    enrolled,
    coursesLive,
    signups,
    attemptsDaily,
    commentsDaily,
    recentUsers,
    recentComments,
    topArticles,
    recentActivity,
    roles,
  };
}

/* ---------------------------------------------------------------- community moderation */

export type ThreadAdminRow = {
  id: string;
  kind: "question" | "post";
  title: string | null;
  body: string;
  status: string;
  pinned: boolean;
  faq: boolean;
  anonymous: boolean;
  comments: number;
  score: number;
  createdAt: Date;
  author: string | null;
  email: string | null;
  groupSlug: string | null;
  groupName: string | null;
  reports: number;
  reasons: string[] | null;
};

/** Q&A questions and group posts for the moderation hub. Reported first on the "reported" tab. */
export async function listThreadsAdmin(tab: string | undefined, q: string | undefined, page: number) {
  const where: SQL[] = [sql`t.deleted_at is null`, sql`(t.kind = 'post' or t.faq)`];
  if (tab === "open" || tab === "closed" || tab === "hidden") where.push(sql`t.status = ${tab}`);
  if (tab === "faq") where.push(sql`t.faq`);
  if (tab === "pinned") where.push(sql`t.pinned`);
  if (q) where.push(sql`(t.title ilike ${like(q)} or t.body ilike ${like(q)})`);
  const reported = tab === "reported";
  if (reported) where.push(sql`r.n > 0`);
  const rows = await db.execute<Record<string, unknown>>(sql`
    with r as (
      select target_id::uuid as id, count(*)::int as n, array_agg(distinct reason) as reasons
      from reports where target_type = 'thread' and status in ('open', 'reviewing') group by target_id
    )
    select t.id, t.kind, t.title, left(t.body, 400) as body, t.status, t.pinned, t.faq, t.anonymous,
           t.comment_count as comments, t.score, t.created_at,
           u.name as author, u.email, g.slug as group_slug, g.name_bn as group_name,
           coalesce(r.n, 0) as reports, r.reasons, ${totalRows} as total
    from forum_threads t
    left join users u on u.id = t.author_id
    left join forum_groups g on g.id = t.group_id
    left join r on r.id = t.id
    where ${sql.join(where, sql` and `)}
    order by ${reported ? sql`r.n desc, t.created_at desc` : sql`t.created_at desc`}
    limit ${PAGE} offset ${(page - 1) * PAGE}`);
  const list = [...rows].map((x) => ({
    id: String(x.id),
    kind: x.kind as "question" | "post",
    title: (x.title as string | null) ?? null,
    body: String(x.body),
    status: String(x.status),
    pinned: !!x.pinned,
    faq: !!x.faq,
    anonymous: !!x.anonymous,
    comments: Number(x.comments),
    score: Number(x.score),
    createdAt: new Date(x.created_at as string),
    author: (x.author as string | null) ?? null,
    email: (x.email as string | null) ?? null,
    groupSlug: (x.group_slug as string | null) ?? null,
    groupName: (x.group_name as string | null) ?? null,
    reports: Number(x.reports),
    reasons: (x.reasons as string[] | null) ?? null,
  })) satisfies ThreadAdminRow[];
  return { rows: list, pages: paged([...rows].map((x) => ({ total: Number(x.total) })), page, PAGE).pages };
}

export type AdminTodo = { key: string; label: string; href: string; n: number };

/**
 * What is waiting for staff, for the admin header's second row: one round trip, every count on an
 * indexed status column. Teachers see their review queue; editors also content and community queues.
 */
export async function adminTodo(content: boolean, admin = false): Promise<AdminTodo[]> {
  const [r] = await db.execute<Record<string, number>>(sql`
    select
      (select count(*)::int from ${attemptAnswers} where ${attemptAnswers.status} = 'needs_review') as review,
      (select count(*)::int from ${questions} where ${questions.status} in ('ai_checked', 'review') and ${questions.parentId} is null) as questions,
      ${content ? sql`(select count(*)::int from ${articles} where ${articles.status} = 'review')` : sql`0`} as articles,
      ${content ? sql`(select count(*)::int from ${contactMessages} where ${contactMessages.status} = 'new')` : sql`0`} as inbox,
      ${content ? sql`(select count(*)::int from ${reports} where ${reports.status} = 'open' and ${reports.targetType} not in ('answer', 'tuition'))` : sql`0`} as reports,
      ${content ? sql`(select count(*)::int from ${writerApplications} where ${writerApplications.status} = 'pending')` : sql`0`} as writers,
      ${admin ? sql`(select count(*)::int from ${jobApplications} where ${jobApplications.status} = 'new')` : sql`0`} as applications
  `);
  const all: AdminTodo[] = [
    { key: "review", label: "Answers to grade", href: "/review", n: Number(r?.review ?? 0) },
    { key: "questions", label: "Questions to review", href: "/questions/review", n: Number(r?.questions ?? 0) },
    { key: "articles", label: "Posts to review", href: "/blog", n: Number(r?.articles ?? 0) },
    { key: "inbox", label: "New messages", href: "/inbox", n: Number(r?.inbox ?? 0) },
    { key: "reports", label: "Open reports", href: "/reports", n: Number(r?.reports ?? 0) },
    { key: "writers", label: "Writer requests", href: "/writers", n: Number(r?.writers ?? 0) },
    { key: "applications", label: "New applications", href: "/applications?status=new", n: Number(r?.applications ?? 0) },
  ];
  return all.filter((t) => t.n > 0);
}

/** Learners given Pro access to one course by hand (newest first). */
export async function courseGrantsAdmin(courseId: string) {
  return db
    .select({ userId: courseGrants.userId, name: users.name, email: users.email, username: users.username, endsAt: courseGrants.endsAt, note: courseGrants.note, createdAt: courseGrants.createdAt })
    .from(courseGrants)
    .innerJoin(users, eq(users.id, courseGrants.userId))
    .where(eq(courseGrants.courseId, courseId))
    .orderBy(desc(courseGrants.createdAt))
    .limit(200);
}
