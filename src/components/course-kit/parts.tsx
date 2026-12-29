import type { ReactNode } from "react";

import { KnowledgeCheck } from "@/components/course-kit/lesson-client";
import { LessonBody } from "@/components/course-kit/lesson-body";
import { CqDeck, ShortQa } from "@/components/course-kit/question-bank";
import { openChecks, type Ask, type Asked } from "@/lib/course-kit/access";
import { byKeyIn, type KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { checkKey, pickChecks } from "@/lib/ict/chapter-check";

/*
 * The parts of a course that can be Pro, by name: "lesson:ch3/conversion", "check:3" (a unit's check), "cq:3" and "short:3" (its
 * written questions), "set:verbs-03", "challenge:hello-world". A page shows them itself when they are open to everyone; when they
 * are Pro it carries only the name, and a Pro learner's browser asks for the rest (actions/course-part.tsx).
 */
export type Part = { ask: Ask; view: (locale: Locale, by: Pick<Asked, "course" | "tier">) => ReactNode };

export async function partOf(k: KitContent, name: string): Promise<Part | null> {
  const [, kind, id] = name.match(/^([a-z]{2,10}):([a-z0-9/-]{1,80})$/) ?? [];
  if (!kind) return null;
  if (kind === "lesson") {
    const f = byKeyIn(k, id);
    return f && { ask: { lesson: id }, view: (locale) => <LessonBody course={k} chapterSlug={f.chapter.slug} lessonSlug={f.lesson.slug} locale={locale} /> };
  }
  if (kind === "set") {
    const at = (await k.sets?.())?.list.find((s) => s.slug === id);
    const show = at && (await k.views?.())?.set;
    return show ? { ask: { set: at.n }, view: (locale) => show(id, locale) } : null;
  }
  if (kind === "challenge") {
    const show = (await k.views?.())?.challenge;
    return show ? { ask: { tool: "challenges" }, view: (locale) => show(id, locale) } : null;
  }
  const unit = k.units.find((u) => String(u.n) === id);
  if (!unit) return null;
  if (kind === "check") {
    // As far as this learner's lessons go.
    return { ask: { check: unit.n }, view: (locale, by) => <KnowledgeCheck checks={pickChecks(openChecks(k, by.course, unit.n, by.tier))} lesson={checkKey(unit.n, k.kit.unit)} L={k.labels(locale)} locale={locale} /> };
  }
  if (kind === "cq" && unit.cq?.length) return { ask: { tool: "tests" }, view: (locale) => <CqDeck items={unit.cq!} L={k.labels(locale)} locale={locale} /> };
  if (kind === "short" && unit.short?.length) return { ask: { tool: "tests" }, view: (locale) => <ShortQa items={unit.short!} L={k.labels(locale)} locale={locale} /> };
  return null;
}
