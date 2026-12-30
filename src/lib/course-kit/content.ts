import type { Block, Chapter, LabId, Lesson } from "@/lib/ict/types";
import { partsOf, type LessonPart } from "@/lib/ict/left";
import { CHECK_MAX } from "@/lib/ict/chapter-check";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";

import type { Kit } from "./kit";
import type { CourseEntry } from "./search";
import type { KitSets, KitViews } from "./sets";
import type { SheetPiece } from "./sheet";

/*
 * A course of the kit, as the server works with it: names and numbers of its units and lessons, which are always at hand, and
 * the texts, which are read when asked for (lib/course-kit/file-course.ts: from the course's files; HSC ICT still from its code).
 * (The lesson model is the one the ICT course began with, lib/ict/types.ts.)
 */
/** A lesson without its text: what menus, lists, locks and progress need. */
export type SlimLesson = Pick<Lesson, "slug" | "row" | "title" | "en" | "minutes" | "level" | "prereq" | "extra"> & {
  /** Questions in its knowledge check, and how many of them are within the syllabus (the unit's check picks from those). */
  checks: number;
  inSyllabus: number;
  parts: LessonPart[];
  /** Labs used inside it. */
  labs: LabId[];
};
export type Unit = Omit<Chapter, "lessons" | "cq" | "short"> & { lessons: SlimLesson[]; /** How many written questions. */ cq: number; short: number };

export type LessonText = Pick<Lesson, "objectives" | "blocks" | "mistakes" | "task">;
export type Bank = Pick<Chapter, "cq" | "short">;
/** For revision: each lesson's own terms, rules and summaries (./sheet.ts). */
export type SheetPieces = Record<string, SheetPiece>;

/** What a course says of itself in code: settings, no text of any lesson. */
export type KitDef = {
  kit: Kit;
  /** How many real board questions a lesson has (its key). */
  board: Record<string, number>;
  /** The player's words: the kit's own, with what this course calls differently. */
  labels: (locale: Locale) => IctLabels;
  /** The course's own place for making things: the code playground or the writing studio. */
  maker: { path: "code" | "studio"; icon: "code" | "studio" };
  /** Words that only name the course, left out of a search inside it. */
  words: string[];
  /** Labs on the course home, how many there are in all, and how many challenges. */
  homeLabs: LabId[];
  labCount: number;
  challenges: number;
  /** What each unit's question is worth in the paper, unit by unit (0: none). */
  marks?: readonly number[];
  /** The tests page's tabs: the sets of these units, or what is still being made. */
  papers?: readonly ({ id: string; bn: string; en: string } & ({ from: number; to: number } | { soon: { bn: string; en: string } }))[];
  /** How its own Pro parts are shown (components/course-kit/parts.tsx). */
  views?: () => Promise<KitViews>;
};

export type KitContent = KitDef & {
  units: Unit[];
  /** The texts, one file at a time. Each throws when it can't be read; ask only for what is known to exist. */
  lesson: (key: string) => Promise<LessonText>;
  /** The knowledge check of a lesson, with its answers. Only for lessons that are open to whoever asks. */
  checks: (key: string) => Promise<Lesson["checks"]>;
  bank: (n: number) => Promise<Bank>;
  entries: () => Promise<CourseEntry[]>;
  sheet: () => Promise<SheetPieces>;
  /** Practice sets, when the course has them. */
  sets?: KitSets;
};

export type Outline = { n: number; slug: string; title: string; /** Not written yet: shown as "coming". */ soon?: boolean; lessons: { slug: string; title: string; minutes: number; key: string; parts: LessonPart[] }[] }[];

export const unitKey = (kit: Kit, n: number) => `${kit.unit}${n}`;
export const lessonKeyIn = (kit: Kit, c: { n: number }, l: { slug: string }) => `${unitKey(kit, c.n)}/${l.slug}`;

/** The course row's key: the lesson's earlier slug when it kept one (`row`), so progress carries over. */
export const rowKeyIn = (kit: Kit, c: { n: number }, l: { slug: string; row?: string }) => `${unitKey(kit, c.n)}/${l.row ?? l.slug}`;

/** Units without the lessons' texts. */
export const slimUnits = (kit: Kit, units: Chapter[], board: Record<string, number>): Unit[] =>
  units.map(({ lessons, cq, short, ...u }) => ({
    ...u,
    cq: cq?.length ?? 0,
    short: short?.length ?? 0,
    lessons: lessons.map((l) => ({
      slug: l.slug,
      ...(l.row ? { row: l.row } : {}),
      title: l.title,
      en: l.en,
      minutes: l.minutes,
      level: l.level,
      ...(l.prereq?.length ? { prereq: l.prereq } : {}),
      ...(l.extra ? { extra: true } : {}),
      checks: l.checks.length,
      inSyllabus: l.checks.filter((q) => !q.beyond).length,
      parts: partsOf(l.blocks as Block[], board[lessonKeyIn(kit, u, l)] ?? 0),
      labs: [...new Set(l.blocks.flatMap((b) => (b.t === "lab" ? [b.lab] : [])))],
    })),
  }));

const outlines = new WeakMap<Unit[], Outline>();
/** The units and lessons, slim (titles and keys only). One object, so a page carries it once however many parts use it. */
export function outlineOf(c: Pick<KitContent, "kit" | "units">): Outline {
  const had = outlines.get(c.units);
  if (had) return had;
  const made: Outline = c.units.map((u) => ({
    n: u.n,
    slug: u.slug,
    title: u.title,
    ...(u.lessons.length ? {} : { soon: true }),
    lessons: u.lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: l.minutes, key: lessonKeyIn(c.kit, u, l), parts: l.parts })),
  }));
  outlines.set(c.units, made);
  return made;
}

export const unitBySlug = (c: KitContent, slug: string) => c.units.find((u) => u.slug === slug) ?? null;

export type Found = { chapter: Unit; lesson: SlimLesson; index: number; prev: SlimLesson | null; next: SlimLesson | null };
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
  return { chapters: c.units.length, lessons: all.length, minutes: all.reduce((n, x) => n + x.lesson.minutes, 0), checks: all.reduce((n, x) => n + x.lesson.checks, 0) };
}
/** How many questions a unit's check has (what pickChecks would pick), without reading them. */
export const checkSize = (u: Unit) => Math.min(CHECK_MAX, u.lessons.reduce((n, l) => n + (l.extra ? 0 : l.inSyllabus), 0));
