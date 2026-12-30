/*
 * Every kind of question a lesson can ask, and how an answer is checked. Pure (tested in
 * questions.test.ts). Lesson practice is checked in the browser — it teaches, it isn't an exam;
 * graded tests go through the exam engine on the server.
 */

import { cleanMarks, sameMarks } from "@/lib/course-kit/marks-text";
import { normSentence } from "@/lib/course-kit/sentence";

export type McqQ = { kind?: "mcq"; q: string; options: string[]; a: number; why: string; hint?: string };
export type MultiQ = { kind: "multi"; q: string; options: string[]; a: number[]; why: string; hint?: string };
export type TfQ = { kind: "tf"; q: string; a: boolean; why: string; hint?: string };
/** `q` marks the gap with ___; any of `accept` is right (case, spaces and Bangla digits don't matter). */
export type FillQ = { kind: "fill"; q: string; accept: string[]; why: string; hint?: string; /** A whole sentence: a wide field, compared without commas, end marks and short forms (course-kit/sentence.ts). */ sentence?: true; /** The sentence without its marks: they are to be put in, and are what is compared (course-kit/marks-text.ts). */ marks?: string };
/** A number answer, e.g. a conversion; `base` lets "0b1010", "1010₂" and "(1010)2" all count. */
export type NumberQ = { kind: "number"; q: string; a: string; base?: 2 | 8 | 10 | 16; why: string; hint?: string };
/** Put in order: `items` are written in the right order and shown shuffled. */
export type OrderQ = { kind: "order"; q: string; items: string[]; why: string; hint?: string };
/** Match each left item with its right item: `pairs` are written matched and the right side is shuffled. */
export type MatchQ = { kind: "match"; q: string; pairs: [string, string][]; why: string; hint?: string };
/** What does this code print? (then it can be run to see). */
export type PredictQ = { kind: "predict"; q: string; lang: "c" | "python"; code: string; a: string; why: string; hint?: string };

/** `beyond`: outside the syllabus (content/beyond.ts): shown as such, only in its lesson's own test. */
export type Question = (McqQ | MultiQ | TfQ | FillQ | NumberQ | OrderQ | MatchQ | PredictQ) & { beyond?: boolean };
export type QuestionKind = NonNullable<Question["kind"]>;
export const kindOf = (q: Question): QuestionKind => q.kind ?? "mcq";

/** The answer a learner gives, by kind. */
export type Answer =
  | { kind: "mcq"; pick: number }
  | { kind: "multi"; picks: number[] }
  | { kind: "tf"; value: boolean }
  | { kind: "fill" | "number" | "predict"; text: string }
  | { kind: "order"; order: number[] } // indexes into q.items, as the learner arranged them
  | { kind: "match"; map: number[] }; // for each left i, the index of the right item chosen

const BN = "০১২৩৪৫৬৭৮৯";
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };

/** Lower-case, Bangla digits → ASCII, spaces squeezed, quotes and full stops at the ends dropped. */
export function normText(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[০-৯]/g, (d) => String(BN.indexOf(d)))
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’।.]+$/g, "")
    .trim();
}

/** "(1010)₂", "1010₂", "0b1010", "1010 2", "১০১০" → "1010"; hex upper-cased; leading zeros dropped. */
export function normNumber(s: string, base?: number): string {
  let t = normText(s).replace(/[₀-₉]/g, (d) => SUB[d] ?? d);
  t = t.replace(/^\((.*)\)\s*(2|8|10|16)$/, "$1").replace(/\s/g, "");
  if (base === 2) t = t.replace(/^0b/, "").replace(/2$/, (m) => (/^[01]+2$/.test(t) ? "" : m));
  if (base === 8) t = t.replace(/^0o/, "").replace(/8$/, (m) => (/^[0-7]+8$/.test(t) ? "" : m));
  if (base === 16) t = t.replace(/^0x/, "").replace(/(16|h)$/, "");
  t = t.toUpperCase();
  if (/^[0-9A-F]+(\.[0-9A-F]+)?$/.test(t)) {
    const [i, f] = t.split(".");
    const int = i.replace(/^0+(?=.)/, "");
    const frac = f?.replace(/0+$/, "");
    return frac ? `${int}.${frac}` : int;
  }
  return t;
}

/** Program output compared line by line, ignoring trailing spaces and a final newline. */
export function normOutput(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n+$/, "")
    .trim();
}

export function isRight(q: Question, a: Answer): boolean {
  switch (kindOf(q)) {
    case "mcq":
      return a.kind === "mcq" && a.pick === (q as McqQ).a;
    case "multi": {
      if (a.kind !== "multi") return false;
      const want = [...(q as MultiQ).a].sort().join(",");
      return [...new Set(a.picks)].sort().join(",") === want;
    }
    case "tf":
      return a.kind === "tf" && a.value === (q as TfQ).a;
    case "fill":
      return a.kind === "fill" && ((q as FillQ).marks ? (q as FillQ).accept.some((x) => sameMarks(x, a.text)) : (q as FillQ).sentence ? (q as FillQ).accept.some((x) => normSentence(x) === normSentence(a.text)) : (q as FillQ).accept.some((x) => normText(x) === normText(a.text)));
    case "number": {
      const n = q as NumberQ;
      return a.kind === "number" && normNumber(a.text, n.base) === normNumber(n.a, n.base);
    }
    case "predict":
      return a.kind === "predict" && normOutput(a.text) === normOutput((q as PredictQ).a);
    case "order":
      return a.kind === "order" && a.order.length === (q as OrderQ).items.length && a.order.every((v, i) => v === i);
    case "match":
      return a.kind === "match" && a.map.length === (q as MatchQ).pairs.length && a.map.every((v, i) => v === i);
  }
}

/** The right answer, written out for the explanation line. */
export function rightAnswerText(q: Question): string {
  switch (kindOf(q)) {
    case "mcq":
      return (q as McqQ).options[(q as McqQ).a];
    case "multi":
      return (q as MultiQ).a.map((i) => (q as MultiQ).options[i]).join(", ");
    case "tf":
      return (q as TfQ).a ? "সত্য" : "মিথ্যা";
    case "fill":
      return (q as FillQ).marks ? cleanMarks((q as FillQ).accept[0]) : (q as FillQ).accept[0];
    case "number":
      return (q as NumberQ).a;
    case "predict":
      return (q as PredictQ).a;
    case "order":
      return (q as OrderQ).items.join(" → ");
    case "match":
      return (q as MatchQ).pairs.map(([l, r]) => `${l} = ${r}`).join("; ");
  }
}

/** A shuffle that is the same on the server and in the browser for the same seed (no hydration jumps). */
export function seededOrder(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Never show an order already solved.
  if (n > 1 && out.every((v, i) => v === i)) [out[0], out[1]] = [out[1], out[0]];
  return out;
}

/** Problems with a question as written (for the content test): empty options, answers out of range… */
export function questionProblems(q: Question): string[] {
  const p: string[] = [];
  if (!q.q.trim()) p.push("empty question");
  if (!q.why.trim()) p.push("no explanation");
  switch (kindOf(q)) {
    case "mcq": {
      const m = q as McqQ;
      if (m.options.length < 2 || !m.options[m.a]) p.push("mcq answer out of range");
      if (new Set(m.options).size !== m.options.length) p.push("duplicate options");
      break;
    }
    case "multi": {
      const m = q as MultiQ;
      if (m.a.length < 1 || m.a.some((i) => !m.options[i])) p.push("multi answer out of range");
      break;
    }
    case "fill":
      if (!(q as FillQ).q.includes("___") || (q as FillQ).accept.length === 0) p.push("fill needs ___ and answers");
      break;
    case "order":
      if ((q as OrderQ).items.length < 3) p.push("order needs 3+ items");
      break;
    case "match":
      if ((q as MatchQ).pairs.length < 3) p.push("match needs 3+ pairs");
      if (new Set((q as MatchQ).pairs.map((x) => x[1])).size !== (q as MatchQ).pairs.length) p.push("match right side repeats");
      break;
    case "predict":
      if (!(q as PredictQ).code.trim()) p.push("predict needs code");
      break;
    default:
      break;
  }
  return p;
}
