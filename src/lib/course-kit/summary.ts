import { checkChapter, checkDue, checkKey, CHECK_SLUG } from "@/lib/ict/chapter-check";
import type { LessonPart } from "@/lib/ict/left";
import type { IctPrefs } from "@/lib/ict/prefs";
import { unitNo } from "@/lib/course-kit/numbers";
import { formatNumber } from "@/lib/i18n/config";

import { allLessons, byKeyIn, lessonKeyIn, writtenUnits, type KitContent } from "./content";

/*
 * What a learner's rows say about a course: units, weak lessons, what comes next, streak, badges, XP.
 * The same reckoning for every course; where the rows come from is the course's own matter.
 */
export type SummaryRow = { lesson: string; done: Date | null; bestScore: number; lastScore: number; total: number; tries: number; answers: unknown[] | null; history: { s: number; t: number; at: string }[]; parts: LessonPart[] | null };
export type SummaryDay = { day: string; kind: string; count: number };

/** Today in Bangladesh (YYYY-MM-DD), the day students count in. */
export function dhakaDay(d = new Date()): string {
  return new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10);
}

export function summarise(course: KitContent, { rows, passes, days, projects, prefs }: { rows: SummaryRow[]; /** Challenges done (their keys). */ passes: string[]; /** Newest first, the last 60 days. */ days: SummaryDay[]; projects: number; prefs: IctPrefs | null }) {
  const units = writtenUnits(course);
  const all = allLessons(course);
  const today = dhakaDay();
  const byLesson = new Map(rows.map((r) => [r.lesson, r]));
  const lessons = Object.fromEntries(rows.map((r) => [r.lesson, { done: !!r.done, best: r.bestScore, last: r.lastScore, total: r.total, tries: r.tries, answers: r.answers ?? null, history: r.history ?? [], parts: r.parts ?? null }]));

  const chapters = units.map((c) => {
    const keys = c.lessons.map((l) => lessonKeyIn(course.kit, c, l));
    const done = keys.filter((k) => byLesson.get(k)?.done).length;
    const scored = keys.map((k) => byLesson.get(k)).filter((r) => r && r.total > 0);
    const accuracy = scored.length ? Math.round((scored.reduce((n, r) => n + r!.lastScore / r!.total, 0) / scored.length) * 100) : null;
    return { n: c.n, slug: c.slug, title: c.title, lessons: keys.length, done, accuracy };
  });

  // Weak: the latest knowledge check under 60 %.
  const weak = rows
    .filter((r) => r.total > 0 && r.lastScore / r.total < 0.6)
    .map((r) => ({ key: r.lesson, score: r.lastScore, total: r.total, ...meta(course, r.lesson) }))
    .filter((r) => r.title)
    .slice(0, 6);

  // Next: a weak lesson first; otherwise the first lesson not done whose prerequisites are done.
  const isDone = (k: string) => !!byLesson.get(k)?.done;
  const lesson =
    weak[0] ??
    all.map((x) => ({ key: x.key, ...meta(course, x.key) })).find((x) => {
      const found = byKeyIn(course, x.key)!;
      return !isDone(x.key) && (found.lesson.prereq ?? []).every(isDone);
    }) ??
    null;
  // A finished chapter's check comes before the next chapter.
  const due = weak[0] ? null : checkDue(units.map((c) => ({ n: c.n, keys: c.lessons.map((l) => lessonKeyIn(course.kit, c, l)) })), lesson?.key ?? null, isDone, (k) => byLesson.has(k));
  const dueIn = due ? units.find((c) => c.n === due) : null;
  const nextLesson = dueIn ? { key: checkKey(dueIn.n, course.kit.unit), title: `${course.labels("bn").chapter} ${formatNumber(unitNo(course.kit, dueIn.n), "bn")} যাচাই`, chapter: dueIn.slug, chapterTitle: dueIn.title, lesson: CHECK_SLUG } : lesson;

  const activeDays = [...new Set(days.filter((d) => d.count > 0).map((d) => d.day))].sort().reverse();
  const streak = streakOf(activeDays);
  const totals = days.reduce<Record<string, number>>((t, d) => ((t[d.kind] = (t[d.kind] ?? 0) + d.count), t), {});
  const doneRows = rows.filter((r) => r.done && !checkChapter(r.lesson));
  const done = doneRows.length;
  const challenges = passes.length;

  const code = course.maker.path === "code";
  const badges = [
    { id: "first-lesson", got: done >= 1 },
    ...(code ? [{ id: "first-run", got: (totals.run ?? 0) >= 1 }] : []),
    { id: "lab-explorer", got: (totals.lab ?? 0) >= 10 },
    { id: "challenger", got: challenges >= 3 },
    ...(code ? [{ id: "coder", got: challenges >= 8 }] : []),
    { id: "streak-7", got: streak >= 7 },
    ...chapters.map((c) => ({ id: `chapter-${c.n}`, got: c.done === c.lessons })),
    { id: "finisher", got: units.length === course.units.length && done === all.length },
  ];
  // XP: lessons 20, each correct answer 2, challenges 30, active days 5 — a gentle count, not a race.
  const xp = done * 20 + rows.reduce((n, r) => n + r.bestScore * 2, 0) + challenges * 30 + activeDays.length * 5;

  return {
    lessons,
    chapters,
    weak,
    next: nextLesson,
    done,
    total: all.length,
    challenges: passes,
    projects,
    streak,
    week: lastDays(days, 7),
    /** Lessons finished today, for the daily goal. */
    doneToday: doneRows.filter((r) => dhakaDay(r.done!) === today).length,
    prefs,
    activity: totals,
    badges,
    xp,
  };
}

function meta(course: KitContent, key: string) {
  const f = byKeyIn(course, key);
  return f ? { title: f.lesson.title, chapter: f.chapter.slug, chapterTitle: f.chapter.title, lesson: f.lesson.slug } : { title: "", chapter: "", chapterTitle: "", lesson: "" };
}

/** Days in a row with any activity, ending today or yesterday. */
export function streakOf(daysDesc: string[], today = dhakaDay()): number {
  if (!daysDesc.length) return 0;
  const dayMs = 86400_000;
  const t = Date.parse(today);
  let expect = Date.parse(daysDesc[0]) === t ? t : t - dayMs;
  let n = 0;
  for (const d of daysDesc) {
    const v = Date.parse(d);
    if (v === expect) {
      n++;
      expect -= dayMs;
    } else if (v < expect) break;
  }
  return n;
}

function lastDays(rows: { day: string; count: number }[], n: number) {
  const out: { day: string; count: number }[] = [];
  const t = Date.parse(dhakaDay());
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(t - i * 86400_000).toISOString().slice(0, 10);
    out.push({ day, count: rows.filter((r) => r.day === day).reduce((s, r) => s + r.count, 0) });
  }
  return out;
}
