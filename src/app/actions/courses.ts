"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import type { SessionUser } from "@/lib/auth/session";
import { logActivity } from "@/lib/audit";
import { roleAtLeast } from "@/lib/auth/session";
import { requestLocale, screenFor } from "@/lib/moderation";
import { canEditCourse, NOT_YOURS } from "@/lib/auth/ownership";
import {
  addNote,
  completeLesson,
  courseExists,
  deleteNote,
  deleteReview,
  enroll,
  getEnrollment,
  lessonCourseId,
  lessonNotesFor,
  myNotes,
  NOTE_COLORS,
  setReviewHidden,
  setReviewReply,
  setWishlist,
  toggleReviewVote,
  touchLesson,
  uncompleteLesson,
  updateNote,
  upsertReview,
  type LessonNote,
} from "@/lib/courses";

const Id = z.uuid();

async function me(): Promise<SessionUser | null> {
  try {
    return await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
}

export async function enrollCourse(courseId: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(courseId).success) return { error: "invalid" };
  if (!(await enroll(user.id, courseId, roleAtLeast(user.role, "editor")))) return { error: "not_found" };
  revalidatePath("/[lang]/courses/[slug]", "page");
  return { ok: true };
}

export async function markLesson(lessonId: string, done: boolean): Promise<{ ok?: boolean; error?: string; missing?: string[]; courseDone?: boolean; serial?: string | null }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(lessonId).success) return { error: "invalid" };
  if (!done) {
    await uncompleteLesson(user.id, lessonId);
    return { ok: true };
  }
  const r = await completeLesson(user.id, lessonId, { staff: roleAtLeast(user.role, "teacher") });
  if (!r.ok) return { error: r.error, missing: r.missing };
  return { ok: true, courseDone: r.courseDone, serial: r.serial };
}

export async function visitLesson(courseId: string, lessonId: string) {
  const user = await me();
  if (!user || !Id.safeParse(courseId).success || !Id.safeParse(lessonId).success) return;
  await touchLesson(user.id, courseId, lessonId);
}

const Color = z.enum(NOTE_COLORS).nullable();
const NoteBody = z.string().trim().min(1).max(10_000);

/** The signed-in student's notes on one lesson (for pages that load notes in the browser, like HSC ICT). */
export async function myLessonNotes(lessonId: string): Promise<{ notes: { id: string; body: string; color: LessonNote["color"]; pinned: boolean; createdAt: string; updatedAt: string }[] } | { error: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(lessonId).success) return { error: "invalid" };
  const notes = await lessonNotesFor(user.id, lessonId);
  return { notes: notes.map((n) => ({ ...n, createdAt: n.createdAt.toISOString(), updatedAt: n.updatedAt.toISOString() })) };
}

/** The learner's notes in one course (the course player's notes sheet). */
export async function myCourseNotes(courseId: string): Promise<{ notes: { id: string; body: string; color: LessonNote["color"]; pinned: boolean; createdAt: string; updatedAt: string; lessonId: string | null; lessonKey: string | null; lessonTitle: string; moduleTitle: string }[] } | { error: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(courseId).success) return { error: "invalid" };
  const rows = await myNotes(user.id, courseId);
  return {
    notes: rows.map((n) => ({ id: n.id, body: n.body, color: n.color, pinned: n.pinned, createdAt: n.createdAt.toISOString(), updatedAt: n.updatedAt.toISOString(), lessonId: n.lessonId, lessonKey: n.lessonKey, lessonTitle: n.lessonTitle, moduleTitle: n.moduleTitle })),
  };
}

/** New note on a lesson the student is enrolled in (staff may note any lesson). */
export async function addLessonNote(lessonId: string, body: string, color: string | null = null): Promise<{ note?: LessonNote; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const b = NoteBody.safeParse(body);
  const c = Color.safeParse(color);
  if (!Id.safeParse(lessonId).success || !b.success || !c.success) return { error: "invalid" };
  const courseId = await lessonCourseId(lessonId);
  if (!courseId) return { error: "not_found" };
  if (!roleAtLeast(user.role, "teacher") && !(await getEnrollment(user.id, courseId))) return { error: "not_enrolled" };
  const note = await addNote(user.id, { lessonId }, b.data, c.data);
  revalidatePath("/[lang]/dashboard/notes", "page");
  return { note };
}

/** New note on a whole course (not tied to one lesson); same rule as a lesson's note. */
export async function addCourseNote(courseId: string, body: string, color: string | null = null): Promise<{ note?: LessonNote; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const b = NoteBody.safeParse(body);
  const c = Color.safeParse(color);
  if (!Id.safeParse(courseId).success || !b.success || !c.success) return { error: "invalid" };
  if (!(await getEnrollment(user.id, courseId)) && !(roleAtLeast(user.role, "teacher") && (await courseExists(courseId)))) return { error: "not_enrolled" };
  const note = await addNote(user.id, { courseId }, b.data, c.data);
  revalidatePath("/[lang]/dashboard/notes", "page");
  return { note };
}

export async function editLessonNote(id: string, patch: { body?: string; color?: string | null; pinned?: boolean }): Promise<{ note?: LessonNote; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const next: { body?: string; color?: (typeof NOTE_COLORS)[number] | null; pinned?: boolean } = {};
  if (patch.body !== undefined) {
    const b = NoteBody.safeParse(patch.body);
    if (!b.success) return { error: "invalid" };
    next.body = b.data;
  }
  if (patch.color !== undefined) {
    const c = Color.safeParse(patch.color);
    if (!c.success) return { error: "invalid" };
    next.color = c.data;
  }
  if (patch.pinned !== undefined) next.pinned = !!patch.pinned;
  const note = await updateNote(user.id, id, next);
  if (!note) return { error: "not_found" };
  revalidatePath("/[lang]/dashboard/notes", "page");
  return { note };
}

export async function removeLessonNote(id: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(id).success) return { error: "invalid" };
  await deleteNote(user.id, id);
  revalidatePath("/[lang]/dashboard/notes", "page");
  return { ok: true };
}

const Review = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().max(1000).optional() });

export async function reviewCourse(courseId: string, rating: number, body?: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = Review.safeParse({ rating, body });
  if (!Id.safeParse(courseId).success || !p.success) return { error: "invalid" };
  const mod = await screenFor(user, "review", p.data.body ?? "", await requestLocale());
  if (!mod.ok) return { error: mod.error };
  if (!(await upsertReview(user.id, courseId, p.data.rating, p.data.body || null))) return { error: "not_enrolled" };
  revalidatePath("/[lang]/courses/[slug]", "page");
  return { ok: true };
}

export async function toggleWishlist(courseId: string, on: boolean): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(courseId).success) return { error: "invalid" };
  await setWishlist(user.id, courseId, on);
  return { ok: true };
}

export async function removeMyReview(courseId: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(courseId).success) return { error: "invalid" };
  await deleteReview(user.id, courseId);
  revalidatePath("/[lang]/courses/[slug]", "page");
  return { ok: true };
}

export async function voteReview(courseId: string, reviewerId: string): Promise<{ voted?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(courseId).success || !z.string().min(1).max(80).safeParse(reviewerId).success) return { error: "invalid" };
  if (reviewerId === user.id) return { error: "own" };
  return { voted: await toggleReviewVote(user.id, reviewerId, courseId) };
}

/** Course team: answer a review (empty text removes the answer). */
export async function replyToReview(courseId: string, reviewerId: string, text: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await actionUser("teacher");
  const t = z.string().trim().max(1500).safeParse(text);
  if (!Id.safeParse(courseId).success || !t.success) return { error: "invalid" };
  if (!(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  await setReviewReply(courseId, reviewerId, user.id, t.data || null);
  await logActivity(user.id, t.data ? "review.reply" : "review.reply_remove", { type: "course", id: courseId }, { reviewerId });
  revalidatePath("/[lang]/courses/[slug]", "page");
  return { ok: true };
}

export async function hideReview(courseId: string, reviewerId: string, hidden: boolean): Promise<{ ok?: boolean; error?: string }> {
  const user = await actionUser("teacher");
  if (!Id.safeParse(courseId).success) return { error: "invalid" };
  if (!(await canEditCourse(user, courseId))) return { error: NOT_YOURS };
  await setReviewHidden(courseId, reviewerId, hidden);
  await logActivity(user.id, hidden ? "review.hide" : "review.show", { type: "course", id: courseId }, { reviewerId });
  revalidatePath("/[lang]/courses/[slug]", "page");
  return { ok: true };
}
