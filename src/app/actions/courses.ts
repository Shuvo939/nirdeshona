"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import type { SessionUser } from "@/lib/auth/session";
import { completeLesson, enroll, saveNote, setWishlist, touchLesson, uncompleteLesson, upsertReview } from "@/lib/courses";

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
  if (!(await enroll(user.id, courseId))) return { error: "not_found" };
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
  const r = await completeLesson(user.id, lessonId);
  if (!r.ok) return { error: r.error, missing: r.missing };
  return { ok: true, courseDone: r.courseDone, serial: r.serial };
}

export async function visitLesson(courseId: string, lessonId: string) {
  const user = await me();
  if (!user || !Id.safeParse(courseId).success || !Id.safeParse(lessonId).success) return;
  await touchLesson(user.id, courseId, lessonId);
}

export async function saveLessonNote(lessonId: string, body: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!Id.safeParse(lessonId).success || body.length > 10_000) return { error: "invalid" };
  await saveNote(user.id, lessonId, body);
  return { ok: true };
}

const Review = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().max(1000).optional() });

export async function reviewCourse(courseId: string, rating: number, body?: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = Review.safeParse({ rating, body });
  if (!Id.safeParse(courseId).success || !p.success) return { error: "invalid" };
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
