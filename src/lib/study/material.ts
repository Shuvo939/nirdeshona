import "server-only";

import { getArticle } from "@/lib/content/queries";
import { myNotes } from "@/lib/courses";
import { plainText } from "@/lib/docs/plain-text";
import { findLesson, lessonByOldSlug, lessonKey } from "@/lib/ict/content";
import { kitMay } from "@/lib/course-kit/access";
import { ICT } from "@/lib/ict/kit";
import { lessonText } from "@/lib/ict/tutor-rules";
import { isLocale } from "@/lib/i18n/config";

/* Study text from the site itself, for the tools: a published post, an ICT lesson open to them, one's own course notes. */

export type Material = { title: string; text: string };
export const MATERIAL_MAX = 12_000;

/** What one of our own addresses says, or null. Only what this person may read, and never a page from elsewhere. */
export async function siteText(link: string, userId: string): Promise<Material | null> {
  let path: string[];
  try {
    const u = new URL(link.trim(), "https://nirdeshona.com");
    if (!/^(www\.)?nirdeshona\.com$/.test(u.hostname)) return null;
    path = decodeURIComponent(u.pathname).split("/").filter(Boolean);
  } catch {
    return null;
  }
  const lang = path[0];
  if (!lang || !isLocale(lang)) return null;
  if (path[1] === "blog" && path.length === 3) {
    const a = await getArticle(lang, path[2]);
    return a && { title: a.article.title, text: plainText(a.article.body).slice(0, MATERIAL_MAX) };
  }
  if (path[1] === "ict" && path.length === 4) {
    const f = findLesson(path[2], path[3]) ?? lessonByOldSlug(path[2], path[3]);
    if (!f || (await kitMay(ICT, userId, { lesson: lessonKey(f.chapter, f.lesson) })) !== "open") return null;
    return { title: f.lesson.title, text: lessonText(f.lesson.blocks).slice(0, MATERIAL_MAX) };
  }
  return null;
}

/** Their course notes, one text for each lesson (or whole course), newest places last as in the course. */
export async function noteTexts(userId: string): Promise<(Material & { id: string; course: string })[]> {
  const by = new Map<string, Material & { id: string; course: string }>();
  for (const n of await myNotes(userId)) {
    const id = n.lessonId ?? n.courseId;
    const at = by.get(id);
    if (at) at.text = `${at.text}\n${n.body}`.slice(0, MATERIAL_MAX);
    else by.set(id, { id, course: n.courseTitle, title: n.lessonTitle || n.courseTitle, text: n.body.slice(0, MATERIAL_MAX) });
  }
  return [...by.values()].slice(0, 200);
}
