/*
 * When the owner should hear about the AI's cost or health (pure). An alert only tells; it never
 * stops anything. Each key is sent once: the key holds the day, or the month and the amount.
 */

export type AlertLimits = { times: number; dayUsd: number; first: number; second: number; third: number; step: number; userPercent: number; geminiUsd: number; geminiPercent: number; failPercent: number };
export type AlertFacts = {
  /** Dhaka, YYYY-MM-DD. */
  day: string;
  /** Without the big jobs the owner started. */
  todayUsd: number;
  /** The same for the 7 days before, on average. */
  usualUsd: number;
  /** Jobs the owner started, today. */
  jobsUsd: number;
  monthUsd: number;
  geminiMonthUsd: number;
  /** A member whose month costs more than their plan leaves; percent of the plan's monthly price. */
  users: { id: string; name: string; usd: number; percent: number }[];
  /** The last 15 minutes. */
  failing: { feature: string; label: string; calls: number; failed: number }[];
  retired: string[];
  /** Models whose marks teachers change too often (lib/exam/shadow-rules). */
  changed: { model: string; reviewed: number; changed: number }[];
};
export type Alert = { key: string; title: string; body: string };

const $ = (n: number) => `$${n < 10 ? n.toFixed(2) : Math.round(n)}`;
/** Fewer calls than this in 15 minutes say nothing about how often it fails. */
export const FAIL_MIN = 10;

/** The month's marks passed so far: the three set, then every `step`. */
export function marksPassed(usd: number, l: Pick<AlertLimits, "first" | "second" | "third" | "step">): number[] {
  const out = [l.first, l.second, l.third].filter((m) => m > 0 && usd >= m);
  if (l.step > 0) for (let m = l.step; m <= usd && out.length < 100; m += l.step) if (m > l.third) out.push(m);
  return out;
}

export function alertsDue(f: AlertFacts, l: AlertLimits): Alert[] {
  const out: Alert[] = [];
  const month = f.day.slice(0, 7);
  if (l.times > 0 && f.todayUsd > l.dayUsd && f.todayUsd > f.usualUsd * l.times)
    out.push({ key: `day:${f.day}`, title: `AI cost today is ${$(f.todayUsd)}`, body: `The 7 days before cost ${$(f.usualUsd)} a day on average.${f.jobsUsd >= 0.01 ? ` Jobs you started (${$(f.jobsUsd)} today) are not in this.` : ""}` });
  // Only the highest mark: a month that jumps over two gets one message.
  const mark = marksPassed(f.monthUsd, l).at(-1);
  if (mark) out.push({ key: `month:${month}:${mark}`, title: `AI cost this month has passed ${$(mark)}`, body: `It is ${$(f.monthUsd)} now, by our own estimate.` });
  if (l.userPercent > 0) for (const u of f.users) if (u.percent >= l.userPercent) out.push({ key: `user:${month}:${u.id}`, title: `One member's AI cost is ${Math.round(u.percent)}% of their plan`, body: `${u.name} has used ${$(u.usd)} this month.` });
  if (l.geminiUsd > 0 && f.geminiMonthUsd >= (l.geminiUsd * l.geminiPercent) / 100)
    out.push({ key: `gemini:${month}`, title: `Gemini is at ${Math.round((f.geminiMonthUsd / l.geminiUsd) * 100)}% of its monthly limit`, body: `${$(f.geminiMonthUsd)} of ${$(l.geminiUsd)}. When Google's limit is reached, Gemini stops answering until next month; raise it in Google AI Studio.` });
  if (l.failPercent > 0)
    for (const x of f.failing)
      if (x.calls >= FAIL_MIN && (x.failed / x.calls) * 100 > l.failPercent) out.push({ key: `fail:${f.day}:${x.feature}`, title: `${x.label} is failing often`, body: `${x.failed} of ${x.calls} calls failed in the last 15 minutes. People get the next model, or are asked to try again.` });
  for (const m of f.retired) out.push({ key: `retired:${m}`, title: "An AI model was switched off", body: `${m} no longer answers. The next model does its work meanwhile; choose another in AI tasks.` });
  for (const m of f.changed) out.push({ key: `marks:${month}:${m.model}`, title: "Teachers often change an AI model's marks", body: `${m.model}: ${m.changed} of ${m.reviewed} answers that teachers looked at in the last 30 days were changed by more than half a mark. See Model test, and choose another model if it goes on.` });
  return out;
}

/** The month's end at today's pace; after the first days, not from one busy morning. */
export function monthForecast(usd: number, now: Date): number {
  const d = new Date(now.getTime() + 6 * 3_600_000);
  const days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const gone = d.getUTCDate() - 1 + (d.getUTCHours() + d.getUTCMinutes() / 60) / 24;
  return usd * (days / Math.max(1, gone));
}
