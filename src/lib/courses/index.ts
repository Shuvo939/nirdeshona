import "server-only";

import { and, asc, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/lib/db";
import { counted } from "@/lib/exam/counted";
import { released } from "@/lib/exam/released";
import { exerciseRefs } from "@/lib/exercises/embed";
import {
  certificates,
  courseLessons,
  courseModules,
  courseReviews,
  courseReviewVotes,
  courses,
  enrollments,
  examAttempts,
  exerciseAttempts,
  exercises,
  courseWishlist,
  lessonNotes,
  lessonProgress,
  levels,
  subjects,
  users,
} from "@/lib/db/schema";

import { courseTier, demoLessons, lessonIsPro, lessonOpen } from "./access";
import { lockedLessons } from "./gating";

/*
 * Course system: catalog, curriculum, enrolment, progress, quiz gates, notes, reviews and certificates.
 * Quiz lessons are finished only when the student has a graded attempt on the linked exam at or
 * above the course's pass percentage — checked on the server, never trusted from the browser.
 */

export type CourseCard = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  coverKey: string | null;
  difficulty: "beginner" | "intermediate" | "advanced";
  instructor: string | null;
  lessons: number;
  minutes: number;
  students: number;
  rating: number | null;
  reviews: number;
  levelBn: string | null;
  levelEn: string | null;
  subjectBn: string | null;
  subjectEn: string | null;
  featured: boolean;
  locale?: string;
  category?: string;
  levelSlug?: string | null;
  subjectSlug?: string | null;
  /** Where the card opens when it is not `/courses/<slug>`. */
  path?: string;
  access?: "free" | "pro" | "mixed";
  priceBdt?: number | null;
};

const cardSelect = {
  id: courses.id,
  slug: courses.slug,
  title: courses.title,
  subtitle: courses.subtitle,
  coverKey: courses.coverKey,
  difficulty: courses.difficulty,
  instructor: sql<string | null>`coalesce(${courses.instructorName}, ${users.name})`,
  lessons: sql<number>`(select count(*)::int from course_lessons l where l.course_id = ${courses.id})`,
  minutes: sql<number>`(select coalesce(sum(l.minutes), 0)::int from course_lessons l where l.course_id = ${courses.id})`,
  students: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id})`,
  rating: sql<number | null>`(select round(avg(r.rating)::numeric, 1)::float from course_reviews r where r.course_id = ${courses.id} and not r.hidden and r.deleted_at is null)`,
  reviews: sql<number>`(select count(*)::int from course_reviews r where r.course_id = ${courses.id} and not r.hidden and r.deleted_at is null)`,
  levelBn: levels.nameBn,
  levelEn: levels.nameEn,
  subjectBn: subjects.nameBn,
  subjectEn: subjects.nameEn,
  featured: courses.featured,
  locale: courses.locale,
  category: courses.category,
  levelSlug: levels.slug,
  subjectSlug: subjects.slug,
  access: courses.access,
  priceBdt: courses.priceBdt,
};

export const COURSE_CATEGORIES = ["basic", "school", "hsc", "admission", "jobs", "skills"] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];
export type CourseFilter = { /** Only these (the next cards of a list). */ ids?: string[]; difficulty?: string; levelId?: string; q?: string; category?: string };

export async function listCourses(locale: string, f: CourseFilter = {}, limit = 60): Promise<CourseCard[]> {
  try {
    const q = f.q?.replace(/[%_\\]/g, "").trim();
    return (await db
      .select(cardSelect)
      .from(courses)
      .leftJoin(users, eq(users.id, courses.instructorId))
      .leftJoin(levels, eq(levels.id, courses.levelId))
      .leftJoin(subjects, eq(subjects.id, courses.subjectId))
      .where(
        and(
          eq(courses.status, "published"),
          f.ids ? inArray(courses.id, f.ids) : undefined,
          f.difficulty === "beginner" || f.difficulty === "intermediate" || f.difficulty === "advanced" ? eq(courses.difficulty, f.difficulty) : undefined,
          f.levelId ? eq(courses.levelId, f.levelId) : undefined,
          f.category && (COURSE_CATEGORIES as readonly string[]).includes(f.category) ? eq(courses.category, f.category as CourseCategory) : undefined,
          q ? sql`(${courses.title} ilike ${"%" + q + "%"} or ${courses.subtitle} ilike ${"%" + q + "%"})` : undefined,
        ),
      )
      // Every published course is listed; the reader's language comes first.
      .orderBy(desc(sql`${courses.locale} = ${locale}`), desc(courses.featured), desc(courses.publishedAt))
      .limit(limit)) as CourseCard[];
  } catch (err) {
    console.error("[courses]", err instanceof Error ? err.message : err);
    return [];
  }
}

export const getCourse = cache(async (slug: string) => {
  const [row] = await db
    .select({ course: courses, instructor: users.name, instructorImage: users.image, instructorUsername: users.username, levelBn: levels.nameBn, levelEn: levels.nameEn, subjectBn: subjects.nameBn, subjectEn: subjects.nameEn })
    .from(courses)
    .leftJoin(users, eq(users.id, courses.instructorId))
    .leftJoin(levels, eq(levels.id, courses.levelId))
    .leftJoin(subjects, eq(subjects.id, courses.subjectId))
    .where(eq(courses.slug, slug));
  return row ?? null;
});

export type Curriculum = { id: string; title: string; lessons: (typeof courseLessons.$inferSelect)[] }[];

export const getCurriculum = cache(async (courseId: string): Promise<Curriculum> => {
  const [mods, lessons, [course]] = await Promise.all([
    db.select().from(courseModules).where(eq(courseModules.courseId, courseId)).orderBy(asc(courseModules.sort)),
    db.select().from(courseLessons).where(eq(courseLessons.courseId, courseId)).orderBy(asc(courseLessons.sort)),
    db.select({ access: courses.access }).from(courses).where(eq(courses.id, courseId)),
  ]);
  const all = mods.map((m) => ({ id: m.id, title: m.title, lessons: lessons.filter((l) => l.moduleId === m.id) }));
  // No demo lesson chosen: the course's first ones are open to look at.
  const order = all.flatMap((m) => m.lessons);
  if (course) for (const i of demoLessons(course.access, order.map((l) => ({ pro: l.pro, preview: l.preview, quiz: l.kind === "quiz" })))) order[i].preview = true;
  return all;
});

export async function courseNumbers(courseId: string) {
  const [r] = await db.execute<{ students: number; rating: number | null; reviews: number; completed: number }>(sql`
    select (select count(*)::int from enrollments where course_id = ${courseId}) as students,
           (select round(avg(rating)::numeric, 1)::float from course_reviews where course_id = ${courseId} and not hidden and deleted_at is null) as rating,
           (select count(*)::int from course_reviews where course_id = ${courseId} and not hidden and deleted_at is null) as reviews,
           (select count(*)::int from enrollments where course_id = ${courseId} and completed_at is not null) as completed`);
  return { students: r?.students ?? 0, rating: r?.rating ?? null, reviews: r?.reviews ?? 0, completed: r?.completed ?? 0 };
}

/** The instructor card on a course page: their bio and what they teach here (published courses only). */
export async function instructorStats(userId: string) {
  const [r] = await db.execute<{ bio: string | null; courses: number; students: number; rating: number | null; reviews: number }>(sql`
    with mine as (select id from courses where instructor_id = ${userId} and status = 'published')
    select (select bio from profiles where user_id = ${userId}) as bio,
           (select count(*)::int from mine) as courses,
           (select count(distinct user_id)::int from enrollments where course_id in (select id from mine)) as students,
           (select round(avg(rating)::numeric, 1)::float from course_reviews where course_id in (select id from mine) and not hidden and deleted_at is null) as rating,
           (select count(*)::int from course_reviews where course_id in (select id from mine) and not hidden and deleted_at is null) as reviews`);
  return { bio: r?.bio?.trim() || null, courses: r?.courses ?? 0, students: r?.students ?? 0, rating: r?.rating ?? null, reviews: r?.reviews ?? 0 };
}

export async function getEnrollment(userId: string, courseId: string) {
  const [e] = await db.select().from(enrollments).where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)));
  return e ?? null;
}

export async function completedLessonIds(userId: string, courseId: string): Promise<Set<string>> {
  const rows = await db.select({ id: lessonProgress.lessonId }).from(lessonProgress).where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.courseId, courseId)));
  return new Set(rows.map((r) => r.id));
}

/** `staff`: may also enter a course that is not published, to look at it. */
export async function enroll(userId: string, courseId: string, staff = false) {
  const [c] = await db.select({ status: courses.status }).from(courses).where(eq(courses.id, courseId));
  if (!c || (c.status !== "published" && !staff)) return false;
  await db.insert(enrollments).values({ userId, courseId }).onConflictDoNothing();
  return true;
}

export async function touchLesson(userId: string, courseId: string, lessonId: string) {
  await db.update(enrollments).set({ lastLessonId: lessonId, lastSeenAt: new Date() }).where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)));
}

/** Best percentage the student has scored on an exam (graded attempts only). */
export async function bestQuizPct(userId: string, examId: string): Promise<number | null> {
  const [r] = await db
    .select({ pct: sql<number | null>`max(case when ${examAttempts.maxScore} > 0 then ${examAttempts.totalScore} / ${examAttempts.maxScore} * 100 end)::float` })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.examId, examId), eq(examAttempts.status, "graded"), counted, released(examAttempts.examId)));
  return r?.pct ?? null;
}

/** The learner's state on a quiz lesson's exam: a running attempt to continue, and the latest finished one. */
export async function quizState(userId: string, examId: string) {
  const rows = await db
    .select({ id: examAttempts.id, status: examAttempts.status, total: examAttempts.totalScore, max: examAttempts.maxScore, expiresAt: examAttempts.expiresAt, shown: sql<boolean>`${released(examAttempts.examId)}` })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), eq(examAttempts.examId, examId)))
    .orderBy(desc(examAttempts.startedAt))
    .limit(20);
  const running = rows.find((r) => r.status === "in_progress" && r.expiresAt.getTime() > Date.now()) ?? null;
  const latest = rows.find((r) => r.status !== "in_progress" && r.shown) ?? null;
  return {
    runningId: running?.id ?? null,
    latest: latest ? { id: latest.id, status: latest.status, pct: latest.max > 0 ? Math.round((Math.max(0, latest.total) / latest.max) * 100) : 0 } : null,
    attempts: rows.length,
  };
}

/** Exercises embedded in a lesson that the learner hasn't passed yet (for lessons that require them). */
export async function unpassedExercises(userId: string, body: string): Promise<string[]> {
  const refs = exerciseRefs(body);
  if (refs.length === 0) return [];
  const rows = await db
    .select({ id: exercises.id, slug: exercises.slug, title: exercises.title })
    .from(exercises)
    .where(and(eq(exercises.status, "published"), inArray(exercises.slug, refs)));
  if (rows.length === 0) return [];
  const passed = await db
    .selectDistinct({ id: exerciseAttempts.exerciseId })
    .from(exerciseAttempts)
    .where(and(eq(exerciseAttempts.userId, userId), eq(exerciseAttempts.passed, true), inArray(exerciseAttempts.exerciseId, rows.map((r) => r.id))));
  const ok = new Set(passed.map((p) => p.id));
  return rows.filter((r) => !ok.has(r.id)).map((r) => r.title);
}

export type CompleteResult =
  | { ok: true; courseDone: boolean; serial: string | null }
  | { ok: false; error: "not_enrolled" | "not_found" | "locked" | "pro" | "quiz_not_passed" | "exercises_not_passed"; missing?: string[] };

/** `staff`: a teacher going through the course; the Pro check is for learners. */
export async function completeLesson(userId: string, lessonId: string, opts: { staff?: boolean } = {}): Promise<CompleteResult> {
  const [row] = await db
    .select({ lesson: courseLessons, passPercent: courses.passPercent, certificate: courses.certificate, title: courses.title, sequential: courses.sequential, access: courses.access })
    .from(courseLessons)
    .innerJoin(courses, eq(courses.id, courseLessons.courseId))
    .where(eq(courseLessons.id, lessonId));
  if (!row) return { ok: false, error: "not_found" };
  const { lesson } = row;
  if (!(await getEnrollment(userId, lesson.courseId))) return { ok: false, error: "not_enrolled" };
  // A lesson the learner can't open can't be finished either, or a certificate could skip the Pro lessons.
  if (!opts.staff && lessonIsPro(row.access, lesson) && !lessonOpen(row.access, lesson, await courseTier(userId, lesson.courseId))) return { ok: false, error: "pro" };
  if (row.sequential) {
    const [curriculum, done] = await Promise.all([getCurriculum(lesson.courseId), completedLessonIds(userId, lesson.courseId)]);
    if (lockedLessons(curriculum.flatMap((m) => m.lessons), done).has(lesson.id)) return { ok: false, error: "locked" };
  }
  if (lesson.kind === "quiz" && lesson.examId) {
    const best = await bestQuizPct(userId, lesson.examId);
    if (best === null || best < row.passPercent) return { ok: false, error: "quiz_not_passed" };
  }
  if (lesson.requireExercises) {
    const missing = await unpassedExercises(userId, lesson.body);
    if (missing.length) return { ok: false, error: "exercises_not_passed", missing };
  }
  await db.insert(lessonProgress).values({ userId, lessonId, courseId: lesson.courseId }).onConflictDoNothing();

  // Course finished? → mark the enrolment and issue the certificate once.
  const [{ total, done }] = await db
    .select({ total: count(), done: sql<number>`(select count(*)::int from ${lessonProgress} p where p.user_id = ${userId} and p.course_id = ${lesson.courseId})` })
    .from(courseLessons)
    .where(eq(courseLessons.courseId, lesson.courseId));
  if (total > 0 && done >= total) {
    await db.update(enrollments).set({ completedAt: sql`coalesce(${enrollments.completedAt}, now())` }).where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, lesson.courseId)));
    const serial = row.certificate ? await issueCertificate(userId, lesson.courseId, row.title) : null;
    return { ok: true, courseDone: true, serial };
  }
  return { ok: true, courseDone: false, serial: null };
}

export async function uncompleteLesson(userId: string, lessonId: string) {
  await db.delete(lessonProgress).where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)));
}

function makeSerial() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `ND-${new Date().getFullYear()}-${code}`;
}

async function issueCertificate(userId: string, courseId: string, courseTitle: string): Promise<string> {
  const [existing] = await db.select({ serial: certificates.serial }).from(certificates).where(and(eq(certificates.userId, userId), eq(certificates.courseId, courseId)));
  if (existing) return existing.serial;
  const [u] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId));
  const [{ minutes }] = await db.select({ minutes: sql<number>`coalesce(sum(${courseLessons.minutes}), 0)::int` }).from(courseLessons).where(eq(courseLessons.courseId, courseId));
  for (let i = 0; i < 3; i++) {
    const serial = makeSerial();
    const res = await db.insert(certificates).values({ serial, userId, courseId, nameOnCertificate: u?.name ?? "—", courseTitle, minutes }).onConflictDoNothing().returning({ serial: certificates.serial });
    if (res.length) return res[0].serial;
    const [again] = await db.select({ serial: certificates.serial }).from(certificates).where(and(eq(certificates.userId, userId), eq(certificates.courseId, courseId)));
    if (again) return again.serial;
  }
  throw new Error("could not issue certificate");
}

export async function getCertificate(serial: string) {
  const [row] = await db
    .select({
      cert: certificates,
      slug: courses.slug,
      locale: courses.locale,
      instructor: sql<string | null>`coalesce(${courses.instructorName}, ${users.name})`,
      lessons: sql<number>`(select count(*)::int from ${courseLessons} l where l.course_id = ${courses.id})`,
      recipientUsername: sql<string | null>`(select u.username from ${users} u where u.id = ${certificates.userId})`,
    })
    .from(certificates)
    .innerJoin(courses, eq(courses.id, certificates.courseId))
    .leftJoin(users, eq(users.id, courses.instructorId))
    .where(eq(certificates.serial, serial));
  return row ?? null;
}

/** Every certificate a learner holds, newest first, with what the sheet needs. */
export async function myCertificates(userId: string) {
  return db
    .select({
      cert: certificates,
      slug: courses.slug,
      instructor: sql<string | null>`coalesce(${courses.instructorName}, ${users.name})`,
      lessons: sql<number>`(select count(*)::int from course_lessons l where l.course_id = ${courses.id})`,
    })
    .from(certificates)
    .innerJoin(courses, eq(courses.id, certificates.courseId))
    .leftJoin(users, eq(users.id, courses.instructorId))
    .where(eq(certificates.userId, userId))
    .orderBy(desc(certificates.issuedAt));
}

/* ---------------------------------------------------------------- lesson notes */

export const NOTE_COLORS = ["yellow", "green", "blue", "red"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export type LessonNote = { id: string; body: string; color: NoteColor | null; pinned: boolean; createdAt: Date; updatedAt: Date };

const noteCols = { id: lessonNotes.id, body: lessonNotes.body, color: lessonNotes.color, pinned: lessonNotes.pinned, createdAt: lessonNotes.createdAt, updatedAt: lessonNotes.updatedAt };

/** A student's notes on one lesson: pinned first, then newest. */
export async function lessonNotesFor(userId: string, lessonId: string): Promise<LessonNote[]> {
  return (await db
    .select(noteCols)
    .from(lessonNotes)
    .where(and(eq(lessonNotes.userId, userId), eq(lessonNotes.lessonId, lessonId), isNull(lessonNotes.deletedAt)))
    .orderBy(desc(lessonNotes.pinned), desc(lessonNotes.createdAt))) as LessonNote[];
}

/** A new note on a lesson, or on a whole course. */
export async function addNote(userId: string, on: { lessonId: string } | { courseId: string }, body: string, color: NoteColor | null): Promise<LessonNote> {
  const [row] = await db.insert(lessonNotes).values({ userId, ...on, body, color }).returning(noteCols);
  return row as LessonNote;
}

export async function updateNote(userId: string, id: string, patch: { body?: string; color?: NoteColor | null; pinned?: boolean }) {
  const [row] = await db
    .update(lessonNotes)
    .set({ ...patch, ...(patch.body !== undefined ? { updatedAt: new Date() } : {}) })
    .where(and(eq(lessonNotes.id, id), eq(lessonNotes.userId, userId), isNull(lessonNotes.deletedAt)))
    .returning(noteCols);
  return (row as LessonNote | undefined) ?? null;
}

/** Move a note to its owner's Trash. */
export async function deleteNote(userId: string, id: string) {
  await db.update(lessonNotes).set({ deletedAt: new Date() }).where(and(eq(lessonNotes.id, id), eq(lessonNotes.userId, userId), isNull(lessonNotes.deletedAt)));
}

/** `lessonId` null (and no lesson or module title) = a note on the course as a whole. */
export type NoteWithPlace = LessonNote & { lessonId: string | null; lessonKey: string | null; lessonTitle: string; lessonSort: number; moduleTitle: string; moduleSort: number; courseId: string; courseTitle: string; courseSlug: string };

/** Every note a student wrote (optionally in one course), in course order; notes on a whole course come first. */
export async function myNotes(userId: string, courseId?: string): Promise<NoteWithPlace[]> {
  return (await db
    .select({
      ...noteCols,
      lessonId: courseLessons.id,
      lessonKey: courseLessons.builtinKey,
      lessonTitle: sql<string>`coalesce(${courseLessons.title}, '')`,
      lessonSort: sql<number>`coalesce(${courseLessons.sort}, -1)`,
      moduleTitle: sql<string>`coalesce(${courseModules.title}, '')`,
      moduleSort: sql<number>`coalesce(${courseModules.sort}, -1)`,
      courseId: courses.id,
      courseTitle: courses.title,
      courseSlug: courses.slug,
    })
    .from(lessonNotes)
    .leftJoin(courseLessons, eq(courseLessons.id, lessonNotes.lessonId))
    .leftJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .innerJoin(courses, eq(courses.id, sql`coalesce(${lessonNotes.courseId}, ${courseLessons.courseId})`))
    .where(and(eq(lessonNotes.userId, userId), isNull(lessonNotes.deletedAt), courseId ? eq(courses.id, courseId) : undefined))
    .orderBy(asc(courses.title), sql`${courseModules.sort} asc nulls first`, sql`${courseLessons.sort} asc nulls first`, desc(lessonNotes.pinned), asc(lessonNotes.createdAt))
    .limit(2000)) as NoteWithPlace[];
}

/* ---------------------------------------------------------------- reviews */

export type ReviewItem = {
  userId: string;
  name: string;
  image: string | null;
  username: string | null;
  rating: number;
  body: string | null;
  hidden: boolean;
  createdAt: Date;
  updatedAt: Date;
  helpful: number;
  voted: boolean;
  completed: boolean;
  reply: string | null;
  replyAt: Date | null;
  replyByName: string | null;
};

/** Reviews with helpful counts, the viewer's votes and whether the reviewer finished the course. Staff also see hidden ones. */
export async function listReviews(courseId: string, opts: { viewerId?: string; staff?: boolean; limit?: number } = {}): Promise<ReviewItem[]> {
  const rows = await db.execute<{
    user_id: string;
    name: string;
    image: string | null;
    username: string | null;
    rating: number;
    body: string | null;
    hidden: boolean;
    created_at: Date;
    updated_at: Date;
    helpful: number;
    voted: boolean;
    completed: boolean;
    reply: string | null;
    replied_at: Date | null;
    reply_by: string | null;
  }>(sql`
    select r.user_id, u.name, u.image, u.username, r.rating, r.body, r.hidden, r.created_at, r.updated_at,
      (select count(*)::int from course_review_votes v where v.reviewer_id = r.user_id and v.course_id = r.course_id) as helpful,
      exists (select 1 from course_review_votes v where v.reviewer_id = r.user_id and v.course_id = r.course_id and v.voter_id = ${opts.viewerId ?? ""}) as voted,
      exists (select 1 from enrollments e where e.user_id = r.user_id and e.course_id = r.course_id and e.completed_at is not null) as completed,
      r.reply, r.replied_at, rb.name as reply_by
    from course_reviews r
    join users u on u.id = r.user_id
    left join users rb on rb.id = r.reply_by
    where r.course_id = ${courseId} and r.deleted_at is null ${opts.staff ? sql`` : sql`and (r.hidden = false or r.user_id = ${opts.viewerId ?? ""})`}
    order by r.updated_at desc
    limit ${opts.limit ?? 200}`);
  return [...rows].map((r) => ({
    userId: r.user_id,
    name: r.name,
    image: r.image,
    username: r.username,
    rating: Number(r.rating),
    body: r.body,
    hidden: r.hidden,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
    helpful: Number(r.helpful),
    voted: !!r.voted,
    completed: !!r.completed,
    reply: r.reply,
    replyAt: r.replied_at ? new Date(r.replied_at) : null,
    replyByName: r.reply_by,
  }));
}

/** The reviewer deletes their review: it leaves the course page and waits in their Trash. */
export async function deleteReview(userId: string, courseId: string) {
  await db
    .update(courseReviews)
    .set({ deletedAt: new Date() })
    .where(and(eq(courseReviews.userId, userId), eq(courseReviews.courseId, courseId), isNull(courseReviews.deletedAt)));
}

/** Toggle "helpful" on someone else's review; returns the new state. */
export async function toggleReviewVote(voterId: string, reviewerId: string, courseId: string): Promise<boolean> {
  if (voterId === reviewerId) return false;
  const del = await db
    .delete(courseReviewVotes)
    .where(and(eq(courseReviewVotes.voterId, voterId), eq(courseReviewVotes.reviewerId, reviewerId), eq(courseReviewVotes.courseId, courseId)))
    .returning({ v: courseReviewVotes.voterId });
  if (del.length) return false;
  await db.insert(courseReviewVotes).values({ voterId, reviewerId, courseId }).onConflictDoNothing();
  return true;
}

export async function setReviewReply(courseId: string, reviewerId: string, staffId: string, reply: string | null) {
  await db
    .update(courseReviews)
    .set({ reply, replyBy: reply ? staffId : null, repliedAt: reply ? new Date() : null })
    .where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.userId, reviewerId)));
}

export async function setReviewHidden(courseId: string, reviewerId: string, hidden: boolean) {
  await db.update(courseReviews).set({ hidden }).where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.userId, reviewerId)));
}

export async function ratingBreakdown(courseId: string): Promise<number[]> {
  const rows = await db
    .select({ rating: courseReviews.rating, n: count() })
    .from(courseReviews)
    .where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.hidden, false), isNull(courseReviews.deletedAt)))
    .groupBy(courseReviews.rating);
  return [5, 4, 3, 2, 1].map((r) => rows.find((x) => x.rating === r)?.n ?? 0);
}

export async function upsertReview(userId: string, courseId: string, rating: number, body: string | null) {
  if (!(await getEnrollment(userId, courseId))) return false;
  await db
    .insert(courseReviews)
    .values({ userId, courseId, rating, body })
    .onConflictDoUpdate({ target: [courseReviews.userId, courseReviews.courseId], set: { rating, body, updatedAt: new Date(), deletedAt: null } });
  return true;
}

/** The student's courses with progress, most recently opened first. */
export async function myCourses(userId: string) {
  const rows = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      builtin: courses.builtin,
      coverKey: courses.coverKey,
      category: courses.category,
      lastLessonId: enrollments.lastLessonId,
      completedAt: enrollments.completedAt,
      lastSeenAt: enrollments.lastSeenAt,
      enrolledAt: enrollments.enrolledAt,
      total: sql<number>`(select count(*)::int from course_lessons l where l.course_id = ${courses.id})`,
      done: sql<number>`(select count(*)::int from lesson_progress p where p.course_id = ${courses.id} and p.user_id = ${userId})`,
      serial: sql<string | null>`(select c.serial from certificates c where c.course_id = ${courses.id} and c.user_id = ${userId})`,
    })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(eq(enrollments.userId, userId))
    .orderBy(sql`coalesce(${enrollments.lastSeenAt}, ${enrollments.enrolledAt}) desc`);
  return rows;
}

/** Lesson ids → whether the student has passed the linked quiz (for the player's sidebar). */
export async function quizScores(userId: string, examIds: string[]) {
  if (!examIds.length) return new Map<string, number>();
  const rows = await db
    .select({ examId: examAttempts.examId, pct: sql<number>`max(case when ${examAttempts.maxScore} > 0 then ${examAttempts.totalScore} / ${examAttempts.maxScore} * 100 end)::float` })
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), inArray(examAttempts.examId, examIds), eq(examAttempts.status, "graded"), counted, released(examAttempts.examId)))
    .groupBy(examAttempts.examId);
  return new Map(rows.map((r) => [r.examId, r.pct]));
}

/* ------------------------------------------------------------------ wishlist */

export async function isWishlisted(userId: string, courseId: string) {
  const [r] = await db.select({ c: courseWishlist.courseId }).from(courseWishlist).where(and(eq(courseWishlist.userId, userId), eq(courseWishlist.courseId, courseId)));
  return !!r;
}

export async function setWishlist(userId: string, courseId: string, on: boolean) {
  if (on) await db.insert(courseWishlist).values({ userId, courseId }).onConflictDoNothing();
  else await db.delete(courseWishlist).where(and(eq(courseWishlist.userId, userId), eq(courseWishlist.courseId, courseId)));
}

export async function myWishlist(userId: string) {
  return db
    .select({ id: courses.id, slug: courses.slug, title: courses.title, subtitle: courses.subtitle, coverKey: courses.coverKey, locale: courses.locale })
    .from(courseWishlist)
    .innerJoin(courses, eq(courses.id, courseWishlist.courseId))
    .where(and(eq(courseWishlist.userId, userId), eq(courses.status, "published")))
    .orderBy(desc(courseWishlist.createdAt))
    .limit(12);
}

/* ------------------------------------------------------------------ statistics */

/** One learner's numbers in one course (the "my progress" page and its summary PDF). */
export async function learnerStats(userId: string, courseId: string, curriculum: Curriculum) {
  const lessons = curriculum.flatMap((m) => m.lessons);
  const quizExamIds = lessons.filter((l) => l.kind === "quiz" && l.examId).map((l) => l.examId!);
  const [done, scores, [notes], [attempts]] = await Promise.all([
    completedLessonIds(userId, courseId),
    quizScores(userId, quizExamIds),
    db
      .select({ n: count() })
      .from(lessonNotes)
      .where(and(eq(lessonNotes.userId, userId), isNull(lessonNotes.deletedAt), or(eq(lessonNotes.courseId, courseId), lessons.length ? inArray(lessonNotes.lessonId, lessons.map((l) => l.id)) : undefined))),
    quizExamIds.length
      ? db.select({ n: count() }).from(examAttempts).where(and(eq(examAttempts.userId, userId), inArray(examAttempts.examId, quizExamIds)))
      : Promise.resolve([{ n: 0 }]),
  ]);
  const minutesDone = lessons.filter((l) => done.has(l.id)).reduce((s, l) => s + l.minutes, 0);
  const minutesTotal = lessons.reduce((s, l) => s + l.minutes, 0);
  return { done, scores, notes: notes?.n ?? 0, quizAttempts: attempts?.n ?? 0, minutesDone, minutesTotal, total: lessons.length };
}

/** Instructor analytics: how far learners get, lesson by lesson, and how quizzes go. */
export async function courseAnalytics(courseId: string, passPercent: number) {
  const curriculum = await getCurriculum(courseId);
  const lessons = curriculum.flatMap((m) => m.lessons);
  const [[totals], perLesson] = await Promise.all([
    db.execute<{ enrolled: number; finished: number; started: number; active7: number }>(sql`
      select count(*)::int as enrolled,
             count(*) filter (where completed_at is not null)::int as finished,
             count(*) filter (where exists (select 1 from lesson_progress p where p.course_id = e.course_id and p.user_id = e.user_id))::int as started,
             count(*) filter (where last_seen_at > now() - interval '7 days')::int as active7
      from enrollments e where e.course_id = ${courseId}`),
    db.select({ lessonId: lessonProgress.lessonId, n: count() }).from(lessonProgress).where(eq(lessonProgress.courseId, courseId)).groupBy(lessonProgress.lessonId),
  ]);
  const doneBy = new Map(perLesson.map((r) => [r.lessonId, r.n]));
  const quizIds = lessons.filter((l) => l.kind === "quiz" && l.examId).map((l) => l.examId!);
  const quiz = quizIds.length
    ? await db
        .select({
          examId: examAttempts.examId,
          attempts: count(),
          avg: sql<number | null>`round(avg(case when ${examAttempts.maxScore} > 0 then ${examAttempts.totalScore} / ${examAttempts.maxScore} * 100 end))::int`,
          passed: sql<number>`count(*) filter (where ${examAttempts.maxScore} > 0 and ${examAttempts.totalScore} / ${examAttempts.maxScore} * 100 >= ${passPercent})::int`,
        })
        .from(examAttempts)
        .innerJoin(enrollments, and(eq(enrollments.userId, examAttempts.userId), eq(enrollments.courseId, courseId)))
        .where(and(inArray(examAttempts.examId, quizIds), eq(examAttempts.status, "graded"), counted))
        .groupBy(examAttempts.examId)
    : [];
  const quizBy = new Map(quiz.map((q) => [q.examId, q]));
  return {
    enrolled: totals?.enrolled ?? 0,
    started: totals?.started ?? 0,
    finished: totals?.finished ?? 0,
    active7: totals?.active7 ?? 0,
    lessons: lessons.map((l) => ({ id: l.id, title: l.title, kind: l.kind, done: doneBy.get(l.id) ?? 0, quiz: l.examId ? (quizBy.get(l.examId) ?? null) : null })),
  };
}

/** The course a lesson belongs to (for permission checks). */
export async function courseExists(courseId: string): Promise<boolean> {
  return !!(await db.select({ id: courses.id }).from(courses).where(eq(courses.id, courseId))).length;
}

export async function lessonCourseId(lessonId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: courseModules.courseId })
    .from(courseLessons)
    .innerJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
    .where(eq(courseLessons.id, lessonId));
  return row?.id ?? null;
}
