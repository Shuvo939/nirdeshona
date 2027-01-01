import type { Block, BoardQ, Challenge, Chapter, LabId, Lesson } from "@/lib/ict/types";
import { partsOf, type LessonPart } from "@/lib/ict/left";
import { CHECK_MAX } from "@/lib/ict/chapter-check";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";

import type { Kit, KitId } from "./kit";
import type { CourseEntry } from "./search";
import type { KitSets, KitViews } from "./sets";
import type { SheetPiece } from "./sheet";

/*
 * A course of the kit, as the server works with it: names and numbers of its units and lessons, which are always at hand, and
 * the texts, which are read when asked for (lib/course-kit/file-course.ts: from the course's files).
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
  /** How many real board questions it has. */
  board?: number;
};
/** A challenge in a list: the task everybody may read, not its tests, hints or answer. */
export type SlimChallenge = Pick<Challenge, "key" | "chapter" | "lang" | "level" | "title" | "md">;
export type Unit = Omit<Chapter, "lessons" | "cq" | "short"> & { lessons: SlimLesson[]; /** How many written questions. */ cq: number; short: number };

export type LessonText = Pick<Lesson, "objectives" | "blocks" | "mistakes" | "task">;
export type Bank = Pick<Chapter, "cq" | "short">;
/** For revision: each lesson's own terms, rules and summaries (./sheet.ts). */
export type SheetPieces = Record<string, SheetPiece>;

/** What a course says of itself in code: settings, no text of any lesson. */
export type KitDef = {
  kit: Kit;
  /** The player's words: the kit's own, with what this course calls differently. */
  labels: (locale: Locale) => IctLabels;
  /** The course's own place for making things: the code playground or the writing studio. */
  maker: { path: "code" | "studio"; icon: "code" | "studio" };
  /** Words that only name the course, left out of a search inside it. */
  words: string[];
  /** Labs on the course home, and how many there are in all. */
  homeLabs: LabId[];
  labCount: number;
  /** Every lab with its unit, when the home shows only some of them. */
  labs?: readonly { id: LabId; chapter: number }[];
  /** The lab where words are learnt, a few each day (the study plan). */
  wordLab?: LabId;
  /** The other paper of the same subject: a learner in both courses has one plan. */
  pair?: KitId;
  /** What each unit's question is worth in the paper, unit by unit (0: none). */
  marks?: readonly number[];
  /** The questions a unit's check is made of (ids of set items), where it is not simply the unit's own. */
  checkItems?: Record<number, string[]>;
  /** The parts of its paper (grammar, writing): the units from … to. */
  papers?: readonly { id: string; bn: string; en: string; from: number; to: number }[];
  /** Its model tests: whole papers of sets nobody has seen (sets marked "model"), in groups. */
  models?: readonly ModelGroup[];
  /** How its own Pro parts are shown (components/course-kit/parts.tsx). */
  views?: () => Promise<KitViews>;
  /** The rules of a practice item, with the lesson each is taught in (its results in the exam hall). */
  rules?: (item: string) => Record<string, { name: string; why: string; lesson: string }> | undefined;
};

/** Model papers of one shape: a question of each item, in this order. They use the items' model sets from `from` on (0 = the first). */
export type ModelGroup = {
  id: string;
  bn: string;
  en: string;
  items?: readonly string[];
  from?: number;
  count: number;
  minutes: number;
  /** Papers whose questions are named one by one. */
  sets?: readonly (readonly string[])[];
  /** Real papers have names of their own ("ঢাকা বোর্ড ২০১৯"); they are not called model tests. */
  names?: readonly { bn: string; en: string }[];
  /** Only listed, never put on top as "the next one" (practicals, whose shape is ours and not the board's). */
  quiet?: true;
  /** So many of the written questions are to be answered; the best ones count. */
  choose?: number;
};

export type KitContent = KitDef & {
  units: Unit[];
  challenges: SlimChallenge[];
  /** The texts, one file at a time. Each throws when it can't be read; ask only for what is known to exist. */
  lesson: (key: string) => Promise<LessonText>;
  /** The knowledge check of a lesson, with its answers. Only for lessons that are open to whoever asks. */
  checks: (key: string) => Promise<Lesson["checks"]>;
  /** The real board questions of a lesson, with their answers. As its checks: only for whoever may open the lesson. */
  board: (key: string) => Promise<BoardQ[]>;
  /** A challenge whole: its tests, hints and answer too. */
  challenge: (key: string) => Promise<Challenge>;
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
export const slimUnits = (kit: Kit, units: Chapter[], board: Record<string, BoardQ[]> = {}): Unit[] =>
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
      parts: partsOf(l.blocks as Block[], board[lessonKeyIn(kit, u, l)]?.length ?? 0),
      labs: [...new Set([...l.blocks.flatMap((b) => (b.t === "lab" ? [b.lab] : [])), ...(l.task?.lab ? [l.task.lab] : [])])],
      ...(board[lessonKeyIn(kit, u, l)]?.length ? { board: board[lessonKeyIn(kit, u, l)].length } : {}),
    })),
  }));

export const slimChallenge = ({ key, chapter, lang, level, title, md }: Challenge): SlimChallenge => ({ key, chapter, lang, level, title, md });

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
/** A lesson reached by its old address (it was split or renamed and kept its row): the lesson that lives there now. */
export function movedIn(c: KitContent, unitSlug: string, oldSlug: string) {
  const chapter = unitBySlug(c, unitSlug);
  const lesson = chapter?.lessons.find((l) => l.row === oldSlug && l.slug !== oldSlug);
  return chapter && lesson ? { chapter, lesson } : null;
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
