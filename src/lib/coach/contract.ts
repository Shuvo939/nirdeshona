import { list, NUMBER, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";
import { toAsciiDigits } from "@/lib/grading/normalize";

import { digest, matchTopic, type CoachLang, type CoachPlan, type CoachStats, type CoachStep } from "./rules";

export type CoachCtx = { lang: CoachLang; stats: CoachStats };

const percents = (text: string) => [...toAsciiDigits(text).matchAll(/(\d+(?:\.\d+)?)\s*(?:%|শতাংশ|percent|per cent)/gi)].map((m) => Number(m[1]));

/** Percentages the results don't have. The change between the two fortnights may be stated too. */
export function madeUpPercents(text: string, stats: CoachStats): number[] {
  const known = [...percents(digest(stats)), 100];
  if (stats.recentPct !== null && stats.earlierPct !== null) known.push(Math.abs(stats.recentPct - stats.earlierPct) * 100);
  return percents(text).filter((n) => !known.some((k) => Math.abs(k - n) <= 1));
}

/** Tips and tasks for a topic that isn't in the results. */
export function unknownTopics(plan: CoachPlan, stats: CoachStats): string[] {
  const said = [...plan.tips.map((t) => t.topic), ...plan.steps.flatMap((s) => (typeof s === "string" || !s.topic ? [] : [s.topic]))];
  return [...new Set(said)].filter((topic) => !matchTopic(topic, stats.topics));
}

const stepText = (s: string | CoachStep) => (typeof s === "string" ? s : s.text);

export const COACH_CONTRACT: Contract<CoachPlan, CoachCtx> = {
  id: "coach.v2",
  budget: "coach",
  temperature: 0.4,
  maxOutputTokens: () => 2000,
  schema: shape({ summary: STRING, steps: list(shape({ day: NUMBER, topic: STRING, activity: { type: "string", enum: ["read", "practice", "review"] }, minutes: NUMBER, text: STRING })), tips: list(shape({ topic: STRING, tip: STRING })) }),
  check(plan, { lang, stats }) {
    if (!plan) return [];
    // Subject names may be in the other language, so they don't count as the coach's own words.
    const said = [plan.summary, ...plan.steps.map(stepText), ...plan.tips.map((t) => t.tip)].join("\n");
    const out: Problem[] = textProblems(said, [lang]);
    const topics = unknownTopics(plan, stats);
    if (topics.length) out.push({ code: "topic", say: `These topics are not in the RESULTS: ${topics.join("; ")}. Use only topics listed there, with the same names.` });
    // Steps may set a goal ("reach 70%"); the summary and tips only report.
    const wrong = madeUpPercents([plan.summary, ...plan.tips.map((t) => t.tip)].join("\n"), stats);
    if (wrong.length) out.push({ code: "number", say: `These percentages are not in the RESULTS: ${wrong.join(", ")}. Use only the numbers given there.` });
    if (!plan.steps.length) out.push({ code: "steps", say: "Give 7-10 tasks for the next 7 days." });
    return out;
  },
};
