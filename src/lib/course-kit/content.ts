import type { Block, Chapter, LabId, Lesson } from "@/lib/ict/types";
import { partsOf, type LessonPart } from "@/lib/ict/left";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";

import type { Kit } from "./kit";
import type { KitSets, KitViews } from "./sets";

/*
 * A course of the kit with its lessons. For the server only: it carries every lesson's text.
 * (The lesson model is the one the ICT course began with, lib/ict/types.ts.)
 */
export type KitContent = {
  kit: Kit;
  units: Chapter[];
  /** How many real board questions a lesson has (its key). */
  board: Record<string, number>;
  /** The player's words: the kit's own, with what this course calls differently. */
  labels: (locale: Locale) => IctLabels;
  /** The course's own place for making things: the code playground or the writing studio. */
  maker: { path: "code" | "studio"; icon: "code" | "studio" };
  /** Search engines may list the course, and the site links to it. */
  open: boolean;
  /** Words that only name the course, left out of a search inside it. */
  words: string[];
  /** Labs on the course home, how many there are in all, and how many challenges. */
  homeLabs: LabId[];
  labCount: number;
  challenges: number;
  /** Practice sets, when the course has them. */
  sets?: () => Promise<KitSets>;
  /** How its own Pro parts are shown (components/course-kit/parts.tsx). */
  views?: () => Promise<KitViews>;
};

export type Outline = { n: number; slug: string; title: string; /** Not written yet: shown as "coming". */ soon?: boolean; lessons: { slug: string; title: string; minutes: number; key: string; parts: LessonPart[] }[] }[];

export const unitKey = (kit: Kit, n: number) => `${kit.unit}${n}`;
export const lessonKeyIn = (kit: Kit, c: { n: number }, l: { slug: string }) => `${unitKey(kit, c.n)}/${l.slug}`;

/** The course row's key: the lesson's earlier slug when it kept one (`row`), so progress carries over. */
export const rowKeyIn = (kit: Kit, c: { n: number }, l: { slug: string; row?: string }) => `${unitKey(kit, c.n)}/${l.row ?? l.slug}`;

const outlines = new Map<string, Outline>();
/** The units and lessons, slim (titles and keys only). One object, so a page carries it once however many parts use it. */
export function outlineOf(c: KitContent): Outline {
  const had = outlines.get(c.kit.id);
  if (had) return had;
  const made: Outline = c.units.map((u) => ({
    n: u.n,
    slug: u.slug,
    title: u.title,
    ...(u.lessons.length ? {} : { soon: true }),
    lessons: u.lessons.map((l) => {
      const key = lessonKeyIn(c.kit, u, l);
      return { slug: l.slug, title: l.title, minutes: l.minutes, key, parts: partsOf(l.blocks as Block[], c.board[key] ?? 0) };
    }),
  }));
  outlines.set(c.kit.id, made);
  return made;
}

export const unitBySlug = (c: KitContent, slug: string) => c.units.find((u) => u.slug === slug) ?? null;

export type Found = { chapter: Chapter; lesson: Lesson; index: number; prev: Lesson | null; next: Lesson | null };
export function findIn(c: KitContent, unitSlug: string, lessonSlug: string): Found | null {
  const chapter = unitBySlug(c, unitSlug);
  const index = chapter?.lessons.findIndex((l) => l.slug === lessonSlug) ?? -1;
  if (!chapter || index < 0) return null;
  return { chapter, lesson: chapter.lessons[index], index, prev: chapter.lessons[index - 1] ?? null, next: chapter.lessons[index + 1] ?? null };
}
export function byKeyIn(c: KitContent, key: string) {
  const [u, l] = key.split("/");
  const chapter = c.units.find((x) => unitKey(c.kit, x.n) === u);
  const lesson = chapter?.lessons.find((x) => x.slug === l);
  return chapter && lesson ? { chapter, lesson } : null;
}
/** Units that have lessons, in order: what "previous" and "next" move through. */
export const writtenUnits = (c: KitContent) => c.units.filter((u) => u.lessons.length > 0);
export const allLessons = (c: KitContent) => c.units.flatMap((u) => u.lessons.map((l) => ({ chapter: u, lesson: l, key: lessonKeyIn(c.kit, u, l) })));
export function totalsOf(c: KitContent) {
  const all = allLessons(c);
  return { chapters: c.units.length, lessons: all.length, minutes: all.reduce((n, x) => n + x.lesson.minutes, 0), checks: all.reduce((n, x) => n + x.lesson.checks.length, 0) };
}
