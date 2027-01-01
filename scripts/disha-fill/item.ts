import katex from "katex";

import type { Lang } from "@/lib/help/agent-core";
import { detectLang } from "@/lib/help/agent-core";
import { numbersIn } from "@/lib/help/kept-match";
import { fit } from "@/lib/help/learned";
import { keepable, keysOf, normOf, readRule, sumKey, workOut, type SumRule } from "@/lib/help/same";

import { chapterOf, chapterSlug, levelSlug, subjectSlug } from "./map";

/* One answer as the writers give it (GUIDE.md), the checks in code, and the row it becomes: the same as lib/help/fill.ts makes. */
export type Item = {
  /** Chapter of map.ts. */ ch: string;
  lang: Lang;
  q: string;
  answer: string;
  short: string;
  simple: string;
  detail?: string;
  asks: string[];
  /** "formula; unit; how" (same.ts readRule) for a sum. */ rule?: string;
  /** Plain sums behind the answer, worked out again here: ["60*1.8", 108]. */ calc?: [string, number][];
  /** Where to read more on our own site. */ links?: { title: string; path: string }[];
  /** For facts of the outside world: the official page that was opened, the day, and until when it may be said. */ from?: { url: string; seen: string; until: string };
  /** Set by put-together.ts. */ id?: string;
};
/** "drop": the question itself is no good; it goes nowhere. */
export type Checked = { verdict: "right" | "wrong" | "unsure" | "drop"; why?: string };

const MATH = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
/** Formulas that don't parse, loose signs, markup the chat doesn't know. */
export function markup(text: string): string | null {
  for (const m of text.match(MATH) ?? []) {
    const tex = m.replace(/^\$+|\$+$/g, "");
    if (/[\u0980-\u09FF]/.test(tex.replace(/\\text\{[^}]*\}/g, ""))) return `Bangla inside a formula, not in \\text{}: ${m.slice(0, 60)}`;
    try {
      katex.renderToString(tex, { throwOnError: true, strict: false });
    } catch (e) {
      return `formula: ${m.slice(0, 60)} (${(e as Error).message.slice(0, 80)})`;
    }
  }
  const bare = text.replace(MATH, "").replace(/```[\s\S]*?```|`[^`]*`/g, "");
  if (bare.includes("$")) return "a lone $";
  if (/\\(?:frac|times|sqrt|text|\(|\[)/.test(bare)) return "TeX outside $";
  if (((bare.match(/\*\*/g) ?? []).length) % 2) return "a lone **";
  if (/<\/?[a-z][^>]*>/i.test(bare)) return "HTML";
  if (((text.match(/```/g) ?? []).length) % 2) return "an open code block";
  if (/\uFFFD|[\u0980-\u09FF]\?{2,}/.test(text)) return "broken letters";
  return null;
}

const words = (s: string) => s.trim().split(/\s+/).length;
const RANGE = { answer: [12, 190], short: [3, 60], simple: [8, 150], detail: [60, 330] } as const;

export const tellings = (i: Item) => [i.answer, i.short, i.simple, ...(i.detail ? [i.detail] : [])];
export const ruleOf = (i: Item): SumRule | null => (i.rule ? readRule(i.rule, i.q, i.answer, i.lang) : null);

/** Everything wrong with one answer that code can see. Empty: it may go to its second reader. */
export function faults(i: Item, paths: Set<string>): string[] {
  const out: string[] = [];
  const no = (bad: unknown, why: string) => void (bad && out.push(why));
  const c = chapterOf(i.ch);
  no(!c, `unknown chapter ${i.ch}`);
  for (const k of ["q", "answer", "short", "simple"] as const) if (typeof i[k] !== "string" || !i[k].trim()) return [`${k} is missing`];
  if (!Array.isArray(i.asks)) return ["asks is missing"];
  for (const k of ["answer", "short", "simple", "detail"] as const) {
    const t = i[k];
    if (!t) continue;
    const [lo, hi] = RANGE[k];
    no(words(t) < (i.calc || i.rule ? 3 : lo) || words(t) > hi, `${k}: ${words(t)} words`);
    const m = markup(t);
    no(m, `${k}: ${m}`);
  }
  const why = fit({ lang: i.lang, question: i.q, answers: tellings(i), kind: i.ch.startsWith("site/") ? "help" : "study" });
  no(why, `fit: ${why}`);
  no(/আমি দিশা|I'?m Disha|নির্দেশনা AI|as an AI/i.test(tellings(i).join("\n")), "says who it is");
  no(i.asks.length < 4 || i.asks.length > 6, `${i.asks.length} other wordings`);
  const norms = new Set([normOf(i.q, i.lang)]);
  for (const a of i.asks) {
    no(!keepable(a, i.answer), `asks, not for everybody: ${a}`);
    no(numbersIn(a) !== numbersIn(i.q), `asks, other numbers: ${a}`);
    no(norms.has(normOf(a, i.lang)), `asks, twice the same: ${a}`);
    norms.add(normOf(a, i.lang));
  }
  no(detectLang(i.q, i.lang) !== i.lang, "the question is in the other language");
  // sumKey() loses ² and ³: "a² + b²" and "a³ + b³" would share one rule (docs/DISHA_FILL.md, "For কাজ ১").
  no(i.rule && /[a-zα-ω)|⁻][²³⁴-⁹ⁿ]/iu.test(i.q), "a rule for a question with powers");
  if (i.rule) no(!ruleOf(i), `rule doesn't give the answer: ${i.rule}`);
  for (const [f, v] of i.calc ?? []) {
    const got = workOut(f);
    no(got === null || Math.abs(got - v) > Math.max(0.011, Math.abs(v) * 0.006), `calc ${f} = ${got}, not ${v}`);
  }
  for (const m of tellings(i).join("\n").matchAll(/\]\(([^)\s]+)\)/g)) no(m[1]!.startsWith("/") && !paths.has(m[1]!.split(/[#?]/)[0]!), `no such page: ${m[1]}`);
  for (const l of i.links ?? []) no(!paths.has(l.path.split(/[#?]/)[0]!), `no such page: ${l.path}`);
  if (i.ch.startsWith("any/facts-")) no(!i.from?.url || !/^https:\/\//.test(i.from.url) || !/^\d{4}-\d\d-\d\d$/.test(i.from.until ?? "") || !i.answer.includes(i.from.url), "a fact without its official page, day and end");
  return out;
}

/** All the keys a question and its other wordings are found by. */
export const keysFor = (i: Item): string[] => {
  const rule = ruleOf(i);
  return [...new Set([...keysOf(i.q, i.lang), ...i.asks.flatMap((a) => keysOf(a, i.lang).slice(1)), ...(rule ? [sumKey(i.q, i.lang)!.key] : [])])].slice(0, 80);
};

const MONTH = 30 * 86_400_000;
export function rowOf(i: Item, batch: string, v: Checked, model: string) {
  const c = chapterOf(i.ch)!;
  const help = c.level === "site";
  const right = v.verdict === "right";
  return {
    locale: i.lang, question: i.q.trim(), norm: normOf(i.q, i.lang), aliases: i.asks.map((a) => a.trim()), answers: [i.answer.trim()],
    forms: { short: i.short.trim(), simple: i.simple.trim(), ...(i.detail && { detail: i.detail.trim() }) },
    kind: help ? "help" : "study", source: "ai", status: right ? "live" : "pending", checked: right ? 1 : 0,
    checking: right ? null : v.verdict === "wrong" ? ("failed" as const) : ("unsure" as const), note: right ? null : (v.why ?? "Not sure.").slice(0, 400),
    keys: keysFor(i), rule: ruleOf(i), provider: "claude", model, fill: `claude/${batch}/${i.ch}`, sources: i.links ?? [],
    level: levelSlug(c.level), subject: subjectSlug(c.book), chapter: chapterSlug(c),
    expiresAt: i.from ? new Date(`${i.from.until}T17:59:59Z`) : help ? new Date(Date.now() + 6 * MONTH) : null,
  };
}
