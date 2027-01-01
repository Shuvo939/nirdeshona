import "server-only";

import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { articles, courses, courseLessons as lessons } from "@/lib/db/schema";
import { getEnrollment } from "@/lib/courses";
import { courseTier, lessonIsPro, lessonOpen } from "@/lib/courses/access";
import { kitContent } from "@/lib/course-kit/all";
import { findIn, lessonKeyIn } from "@/lib/course-kit/content";
import { KIT_LIST, KITS, type KitId } from "@/lib/course-kit/kit";

import type { Lang } from "./agent-core";
import { markedRef } from "./learned";

/*
 * Where Disha is being asked, read from the page's own address: a lesson of a built-in course (HSC ICT, the
 * English courses), a lesson of another course, an article or blog post, or an ordinary page. Only text this reader may open is
 * used (published posts, lessons open to them).
 */
export type Place = { kind: "course"; kit: KitId; lesson?: string } | { kind: "read"; what: "lesson" | "post"; title: string; path: string; text: string; /** What it is, for a kept answer ("article:<id>"). */ ref: string; /** Only for those who may open it ("course:<id>"). */ access?: string } | { kind: "page" };

const PAGE: Place = { kind: "page" };
const UUID = /^[0-9a-f-]{36}$/;
/** First parts of addresses that never hold an article, so an ordinary page costs no query. */
const NOT_POSTS = new Set(["exams", "courses", "community", "dashboard", "messages", "help", "docs", "study", "tools", "u", "search", "documents", "quotes", "circulars", "institutions", "admin", "account"]);

export async function placeOf(path: string | undefined, userId: string | null): Promise<Place> {
  if (!path) return PAGE;
  const [locale, a, b, c, d] = path.split(/[?#]/)[0].split("/").filter(Boolean).map(safe);
  if (locale !== "bn" && locale !== "en") return PAGE;
  const kit = KIT_LIST.find((k) => k.path === `/${a}`)?.id;
  if (kit) {
    const course = b && c ? await kitContent(kit, true).catch(() => null) : null;
    const found = course && findIn(course, b, c);
    return { kind: "course", kit, lesson: found ? lessonKeyIn(course.kit, found.chapter, found.lesson) : undefined };
  }
  if (a === "courses" && c === "learn" && d && UUID.test(d)) return lessonPlace(b, d, locale, userId);
  const slug = a === "blog" ? b : c;
  if (!slug || NOT_POSTS.has(a) || slug.length > 200) return PAGE;
  const [post] = await db
    .select({ id: articles.id, title: articles.title, body: articles.body })
    .from(articles)
    .where(and(eq(articles.locale, locale), eq(articles.slug, slug), eq(articles.status, "published")))
    .limit(1);
  return post ? { kind: "read", what: "post", title: post.title, path: path.split(/[?#]/)[0], text: post.body, ref: `article:${post.id}` } : PAGE;
}

async function lessonPlace(slug: string, id: string, locale: Lang, userId: string | null): Promise<Place> {
  const [row] = await db.select({ lesson: lessons, course: courses }).from(lessons).innerJoin(courses, eq(courses.id, lessons.courseId)).where(eq(lessons.id, id)).limit(1);
  if (!row || row.course.slug !== slug || row.course.status !== "published") return PAGE;
  const { lesson, course } = row;
  // The same rule as the lesson page: a free preview, or an enrolled learner whose tier opens it.
  if (!lesson.preview) {
    if (!userId || !(await getEnrollment(userId, course.id))) return PAGE;
    if (!lessonOpen(course.access, lesson, await courseTier(userId, course.id).catch(() => "free"))) return PAGE;
  }
  return { kind: "read", what: "lesson", title: lesson.title, path: `/${locale}/courses/${slug}/learn/${id}`, text: lesson.body ?? "", ref: markedRef(`lesson:${id}`, lesson.body ?? ""), ...(!lesson.preview && lessonIsPro(course.access, lesson) && { access: `course:${course.id}` }) };
}

/** The same place as a word, for the key of a kept answer about it. */
export const placeName = (p: Place) => (p.kind === "read" ? p.path : p.kind === "course" ? `${KITS[p.kit].path}/${p.lesson ?? ""}` : "");

function safe(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
