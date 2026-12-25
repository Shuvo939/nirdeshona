import type { Chapter, Lesson } from "../types";

import { ch1 } from "./ch1";
import { ch2 } from "./ch2";
import { ch3 } from "./ch3";
import { ch4 } from "./ch4";
import { ch5 } from "./ch5";
import { ch6 } from "./ch6";
import { withMore } from "./more";

/** The six HSC ICT chapters, in textbook order. */
export const RAW_CHAPTERS: Chapter[] = [ch1, ch2, ch3, ch4, ch5, ch6];
export const CHAPTERS: Chapter[] = RAW_CHAPTERS.map(withMore);

export const lessonKey = (c: Chapter, l: Lesson) => `ch${c.n}/${l.slug}`;
/** The course row's key: the lesson's earlier slug when it kept one (`row`), so progress carries over. */
export const rowKey = (c: Chapter, l: Lesson) => `ch${c.n}/${l.row ?? l.slug}`;

/** A lesson reached by its old address (a `row` slug): the lesson that now lives there. */
export function lessonByOldSlug(chapterSlug: string, oldSlug: string) {
  const chapter = CHAPTERS.find((c) => c.slug === chapterSlug);
  const lesson = chapter?.lessons.find((l) => l.row === oldSlug && l.slug !== oldSlug);
  return chapter && lesson ? { chapter, lesson } : null;
}

export function chapterBySlug(slug: string) {
  return CHAPTERS.find((c) => c.slug === slug) ?? null;
}

export function findLesson(chapterSlug: string, lessonSlug: string) {
  const chapter = chapterBySlug(chapterSlug);
  const index = chapter?.lessons.findIndex((l) => l.slug === lessonSlug) ?? -1;
  if (!chapter || index < 0) return null;
  return { chapter, lesson: chapter.lessons[index], index, prev: chapter.lessons[index - 1] ?? null, next: chapter.lessons[index + 1] ?? null };
}

/** "ch3/conversion" → its chapter and lesson. */
export function byKey(key: string) {
  const [c, l] = key.split("/");
  const chapter = CHAPTERS.find((x) => `ch${x.n}` === c);
  const lesson = chapter?.lessons.find((x) => x.slug === l);
  return chapter && lesson ? { chapter, lesson } : null;
}

export const ALL_LESSONS = CHAPTERS.flatMap((c) => c.lessons.map((l) => ({ chapter: c, lesson: l, key: lessonKey(c, l) })));

export const totals = {
  chapters: CHAPTERS.length,
  lessons: ALL_LESSONS.length,
  minutes: ALL_LESSONS.reduce((n, x) => n + x.lesson.minutes, 0),
  checks: ALL_LESSONS.reduce((n, x) => n + x.lesson.checks.length, 0),
};
