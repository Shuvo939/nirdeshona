import { list, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";
import { normalizeText, toAsciiDigits } from "@/lib/grading/normalize";

import { digest, topicName, type CoachLang, type CoachPlan, type CoachStats } from "./rules";

export type CoachCtx = { lang: CoachLang; stats: CoachStats };

const percents = (text: string) => [...toAsciiDigits(text).matchAll(/(\d+(?:\.\d+)?)\s*(?:%|শতাংশ|percent|per cent)/gi)].map((m) => Number(m[1]));

/** Percentages the results don't have. The change between the two fortnights may be stated too. */
export function madeUpPercents(text: string, stats: CoachStats): number[] {
  const known = [...percents(digest(stats)), 100];
  if (stats.recentPct !== null && stats.earlierPct !== null) known.push(Math.abs(stats.recentPct - stats.earlierPct) * 100);
  return percents(text).filter((n) => !known.some((k) => Math.abs(k - n) <= 1));
}

/** Tips for a topic that isn't in the results. */
export function unknownTopics(plan: CoachPlan, stats: CoachStats): string[] {
  const names = stats.topics.flatMap((t) => [t.subject, t.chapter ?? "", topicName(t)]).map((n) => normalizeText(n)).filter((n) => n.length >= 2);
  return plan.tips
    .map((t) => t.topic)
    .filter((topic) => {
      const n = normalizeText(topic);
      return !names.some((k) => n === k || (n.length >= 3 && k.includes(n)) || (k.length >= 3 && n.includes(k)));
    });
}

export const COACH_CONTRACT: Contract<CoachPlan, CoachCtx> = {
  id: "coach.v1",
  budget: "coach",
  temperature: 0.4,
  maxOutputTokens: () => 1200,
  schema: shape({ summary: STRING, steps: list(STRING), tips: list(shape({ topic: STRING, tip: STRING })) }),
  check(plan, { lang, stats }) {
    if (!plan) return [];
    // Subject names may be in the other language, so they don't count as the coach's own words.
    const said = [plan.summary, ...plan.steps, ...plan.tips.map((t) => t.tip)].join("\n");
    const out: Problem[] = textProblems(said, [lang]);
    const topics = unknownTopics(plan, stats);
    if (topics.length) out.push({ code: "topic", say: `These topics are not in the RESULTS: ${topics.join("; ")}. Give tips only for topics listed there, with the same names.` });
    // Steps may set a goal ("reach 70%"); the summary and tips only report.
    const wrong = madeUpPercents([plan.summary, ...plan.tips.map((t) => t.tip)].join("\n"), stats);
    if (wrong.length) out.push({ code: "number", say: `These percentages are not in the RESULTS: ${wrong.join(", ")}. Use only the numbers given there.` });
    if (!plan.steps.length) out.push({ code: "steps", say: "Give 3-7 steps for the next 7 days." });
    return out;
  },
};
