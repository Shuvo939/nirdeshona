import type { ReactNode } from "react";

import { LessonBody } from "@/components/course-kit/lesson-body";
import { CqDeck, ShortQa } from "@/components/course-kit/question-bank";
import { ProWall } from "@/components/course-kit/pro-gate";
import { BoardCheck } from "@/components/course-kit/board-check";
import { UnitCheck } from "@/components/course-kit/unit-check";
import { openChecks, type Ask, type Asked } from "@/lib/course-kit/access";
import { boardMinutes, worthOf } from "@/lib/course-kit/papers";
import { checkKey } from "@/lib/ict/chapter-check";
import { byKeyIn, lessonKeyIn, type KitContent } from "@/lib/course-kit/content";
import { checkRounds, findSet, practiceRows, practiceSet } from "@/lib/course-kit/sets";
import type { Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";

/*
 * The parts of a course for enrolled or Pro learners, by name: "lesson:ch3/conversion", "check:3" (a unit's check), "cq:3" and "short:3" (its
 * written questions), "set:verbs-03", "challenge:hello-world". A page shows them itself only when they are open to everyone (a demo
 * lesson); else it carries the name, and the learner's browser asks for the rest (actions/course-part.tsx).
 */
export type Part = { ask: Ask; /** Its texts are read here, so a file that can't be read is an error now, not half a part later. */ view: (locale: Locale, by: Pick<Asked, "course" | "tier">) => Promise<ReactNode> };

export async function partOf(k: KitContent, name: string): Promise<Part | null> {
  const [, kind, id] = name.match(/^([a-z]{2,10}):([a-z0-9/-]{1,80})$/) ?? [];
  if (!kind) return null;
  if (kind === "lesson") {
    const f = byKeyIn(k, id);
    return f && { ask: { lesson: id }, view: (locale) => LessonBody({ course: k, chapterSlug: f.chapter.slug, lessonSlug: f.lesson.slug, locale }) };
  }
  if (kind === "set") {
    const at = practiceSet(k.sets, id);
    const show = at && (await k.views?.())?.set;
    return show ? { ask: { set: at.row.n }, view: async (locale) => show(id, locale) } : null;
  }
  if (kind === "challenge") {
    const show = (await k.views?.())?.challenge;
    return show ? { ask: { tool: "challenges" }, view: async (locale) => show(id, locale) } : null;
  }
  const unit = k.units.find((u) => String(u.n) === id);
  if (!unit) return null;
  if (kind === "check") {
    // A whole question of the paper where the course has them (papers.ts), else questions from the lessons.
    const rounds = checkRounds(k, unit.n);
    if (rounds) {
      const parts = rounds[0].map((s) => findSet(k.sets, s)!.item);
      const size = (items: typeof parts) => ({ marks: items.reduce((n, i) => n + worthOf(k, i), 0), minutes: Math.ceil(boardMinutes(k, items)) });
      const mcq = parts.filter((i) => i.mcq);
      return { ask: { check: unit.n }, view: async (locale) => <BoardCheck unit={unit.n} keyOf={checkKey(unit.n, k.kit.unit)} name={parts.map((i) => i.name).join(", ")} {...size(parts)} mcq={mcq.length && mcq.length < parts.length ? size(mcq) : undefined} bn={mcq.length > 0} write={parts.some((i) => i.write)} rounds={rounds} items={parts.filter((i) => practiceRows(i).length).map((i) => ({ id: i.id, name: i.name, rows: practiceRows(i) }))} unitSlug={unit.slug} lessons={unit.lessons.filter((l) => !l.extra).map((l) => ({ key: lessonKeyIn(k.kit, unit, l), slug: l.slug, title: locale === "bn" ? l.title : l.en }))} locale={locale} /> };
    }
    // As far as this learner's lessons go.
    return { ask: { check: unit.n }, view: async (locale, by) => {
      const lessons = openChecks(k, by.course, unit.n, by.tier);
      const own = await UnitCheck({ course: k, n: unit.n, lessons, locale });
      return lessons.length < unit.lessons.length ? (
        <>
          {own}
          <ProWall locale={locale} title={ICT_PRO[locale].checkTitle} compact />
        </>
      ) : (
        own
      );
    } };
  }
  if ((kind === "cq" && unit.cq) || (kind === "short" && unit.short)) return { ask: { tool: "tests" }, view: (locale) => Written({ course: k, n: unit.n, kind, locale }) };
  return null;
}

/** A unit's written questions with their answers. */
async function Written({ course, n, kind, locale }: { course: KitContent; n: number; kind: "cq" | "short"; locale: Locale }) {
  const { cq = [], short = [] } = await course.bank(n);
  const L = course.labels(locale);
  return kind === "cq" ? <CqDeck items={cq} L={L} locale={locale} /> : <ShortQa items={short} L={L} locale={locale} />;
}
