import "server-only";

import type { CoachReport } from "@/components/study/coach/view";
import { coachExtras, coachReady, coachStats, savedAdvice } from "@/lib/coach";
import { MIN_ANSWERS } from "@/lib/coach/rules";
import { coachSample } from "@/lib/coach/sample";
import { creditsFor } from "@/lib/credits";
import { formatDate, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { plannerText } from "@/lib/i18n/planner";
import { readPrefs } from "@/lib/prefs";
import { itemsOn } from "@/lib/study/plan-items";
import { examRoutine, getBoard, getPlan, oldRoutines, plannerStreak, tickDone } from "@/lib/study/planner";
import { addDays, daysLeft, dhakaNow } from "@/lib/study/planner-rules";
import { sampleBoard } from "@/lib/study/planner-sample";
import { getRun } from "@/lib/study/runs";
import { href } from "@/lib/utils";
import { writingProgress } from "@/lib/writing";

import type { DeskTool } from "./tools";

/*
 * What each study tool starts with. The tool's own page and Disha (GET /api/study/desk) both read it
 * here, so a tool is the same in both. Everything in it is plain JSON. A guest gets the samples.
 */

export type DeskQuery = { /** An earlier result to open. */ run?: string; /** The planner's day. */ d?: string };

const before = (credits: Awaited<ReturnType<typeof creditsFor>>) => ({ left: credits.left, renewsAt: credits.renewsAt });

async function pdf(lang: Locale, userId: string | null, q: DeskQuery) {
  const [credits, run, prefs] = userId ? await Promise.all([creditsFor(userId), getRun(userId, q.run, "pdf"), readPrefs(userId)]) : [null, null, null];
  return {
    tool: "pdf" as const,
    keeps: prefs?.toolHistory ?? true,
    run,
    props: { lang, text: getDict(lang).study.pdf.text, userId, credits: credits && { ...before(credits), costs: { ask: credits.prices.pdf, job: credits.prices.pdfjob, scan: credits.prices.scan } } },
  };
}

async function quiz(lang: Locale, userId: string | null, q: DeskQuery) {
  const [credits, run, prefs] = userId ? await Promise.all([creditsFor(userId), getRun(userId, q.run, "quiz"), readPrefs(userId)]) : [null, null, null];
  return {
    tool: "quiz" as const,
    keeps: prefs?.toolHistory ?? true,
    props: { lang, text: getDict(lang).study.quizMaker.text, userId, credits: credits && { ...before(credits), costs: { 5: credits.prices.quiz5, 10: credits.prices.quiz10 } as Record<number, number> }, run },
  };
}

async function writing(lang: Locale, userId: string | null, q: DeskQuery) {
  const [credits, run, progress, prefs] = userId
    ? await Promise.all([creditsFor(userId), getRun(userId, q.run, "writing"), writingProgress(userId).catch(() => null), readPrefs(userId)])
    : [null, null, null, null];
  const parent = userId && run?.parentId ? await getRun(userId, run.parentId, "writing") : null;
  return {
    tool: "writing" as const,
    keeps: prefs?.toolHistory ?? true,
    props: { lang, L: getDict(lang).study.writing, userId, credits: credits && { ...before(credits), cost: credits.prices.writing }, run, before: parent?.result ?? null, progress },
  };
}

async function coach(lang: Locale, userId: string | null) {
  if (!userId) {
    const s = coachSample(lang);
    return { tool: "coach" as const, props: { lang, stats: s.stats, extras: s.extras, ready: s.ready, report: s.report, goal: { left: 74 as number | null }, advice: { ...s.advice, createdAt: new Date().toISOString() }, credits: null, enough: true, details: s.details } };
  }
  const today = dhakaNow().day;
  const [stats, extras, ready, credits, plan, board] = await Promise.all([coachStats(userId, lang), coachExtras(userId), coachReady(userId, lang), creditsFor(userId), getPlan(userId), getBoard(userId, addDays(today, -13), today)]);
  const advice = await savedAdvice(userId, stats, lang);
  // Seven days up to today, and the seven before.
  const span = (back: number) => {
    const days = Array.from({ length: 7 }, (_, k) => addDays(today, -back - k));
    const items = days.flatMap((d) => itemsOn(board, d));
    return { tasks: [items.filter((i) => i.done).length, items.length] as [number, number], focus: Math.round(board.focus.filter((f) => days.includes(f.day)).reduce((n, f) => n + f.seconds, 0) / 60) };
  };
  const [now, earlier] = [span(0), span(7)];
  const report: CoachReport = { tasks: { now: now.tasks, before: earlier.tasks }, focus: { now: now.focus, before: earlier.focus } };
  return {
    tool: "coach" as const,
    props: { lang, stats, extras, ready, report, goal: { left: plan.targetDate ? daysLeft(plan.targetDate, today) : null }, advice, credits: { ...before(credits), cost: credits.prices.coach }, enough: stats.answered >= MIN_ANSWERS * 3 },
  };
}

async function planner(lang: Locale, userId: string | null, q: DeskQuery) {
  const now = new Date();
  const today = dhakaNow(now);
  if (!userId)
    return {
      tool: "planner" as const,
      props: {
        lang,
        today,
        start: today.day,
        range: { from: addDays(today.day, -400), to: addDays(today.day, 400) },
        board: sampleBoard(lang, today.day),
        plan: { title: plannerText(lang).goal.namePh.replace(/^[^:]*: |^e\.g\. /, ""), targetDate: addDays(today.day, 74), remindMin: null, setup: null, missedUntil: null },
        daysLeft: 74,
        streak: 9,
        exams: [],
        old: [],
        sample: true,
      },
    };
  const asked = q.d && /^\d{4}-\d{2}-\d{2}$/.test(q.d) && !Number.isNaN(Date.parse(q.d)) ? q.d : today.day;
  const start = asked < addDays(today.day, -370) || asked > addDays(today.day, 370) ? today.day : asked;
  // The month that is asked for with its neighbours' days, and always the last and the coming week.
  const least = (a: string, b: string) => (a < b ? a : b);
  const most = (a: string, b: string) => (a > b ? a : b);
  const range = { from: least(addDays(`${start.slice(0, 7)}-01`, -7), addDays(today.day, -8)), to: most(addDays(`${start.slice(0, 7)}-28`, 12), addDays(today.day, 14)) };
  const [plan, board, streak, exams, old] = await Promise.all([getPlan(userId), getBoard(userId, range.from, range.to), plannerStreak(userId, now), examRoutine(userId, now), oldRoutines(userId)]);
  return {
    tool: "planner" as const,
    props: {
      lang,
      today,
      start,
      range,
      board: { ...(await tickDone(userId, board, today.day)), focus: board.focus },
      plan,
      daysLeft: plan.targetDate ? daysLeft(plan.targetDate, today.day) : null,
      streak,
      exams: exams.map((e) => ({ id: e.id, href: href(lang, `/exams/${e.slug}`), title: e.title, when: formatDate(e.startsAt, lang, true), kind: e.kind })),
      old,
    },
  };
}

const LOAD = { pdf, quiz, writing, coach, planner };
export type DeskData<T extends DeskTool = DeskTool> = Awaited<ReturnType<(typeof LOAD)[T]>>;

export const deskData = <T extends DeskTool>(tool: T, lang: Locale, userId: string | null, q: DeskQuery = {}) => LOAD[tool](lang, userId, q) as Promise<DeskData<T>>;
