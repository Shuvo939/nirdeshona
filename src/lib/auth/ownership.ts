import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { courseLessons, courseModules, courses, exams, exercises, questions } from "@/lib/db/schema";

import { ownsOrEditor } from "./ownership-rules";
import type { SessionUser } from "./session";

export { ownsOrEditor } from "./ownership-rules";

/*
 * Instructors (teachers through a member role) change their own work only, like on Udemy;
 * platform staff change anyone's. Used by every exam, question and course mutation, and by the editor pages.
 */

export async function canEditExam(user: Pick<SessionUser, "id" | "role" | "instructorOnly">, examId: string) {
  const [r] = await db.select({ by: exams.createdBy }).from(exams).where(eq(exams.id, examId));
  return !!r && ownsOrEditor(user, r.by);
}

export async function canEditQuestion(user: Pick<SessionUser, "id" | "role" | "instructorOnly">, questionId: string) {
  const [r] = await db.select({ by: questions.createdBy }).from(questions).where(eq(questions.id, questionId));
  return !!r && ownsOrEditor(user, r.by);
}

export async function canEditExercise(user: Pick<SessionUser, "id" | "role" | "instructorOnly">, exerciseId: string) {
  const [r] = await db.select({ by: exercises.createdBy }).from(exercises).where(eq(exercises.id, exerciseId));
  return !!r && ownsOrEditor(user, r.by);
}

export async function canEditCourse(user: Pick<SessionUser, "id" | "role" | "instructorOnly">, courseId: string) {
  const [r] = await db.select({ by: courses.createdBy, instructor: courses.instructorId }).from(courses).where(eq(courses.id, courseId));
  return !!r && (ownsOrEditor(user, r.by) || r.instructor === user.id);
}

export async function courseOfModule(moduleId: string) {
  const [r] = await db.select({ id: courseModules.courseId }).from(courseModules).where(eq(courseModules.id, moduleId));
  return r?.id ?? null;
}

export async function courseOfLesson(lessonId: string) {
  const [r] = await db.select({ id: courseLessons.courseId }).from(courseLessons).where(eq(courseLessons.id, lessonId));
  return r?.id ?? null;
}

/** The error every guarded action returns (shown as is in the console; Studio shows its own words). */
export const NOT_YOURS = "You can only change your own work.";
