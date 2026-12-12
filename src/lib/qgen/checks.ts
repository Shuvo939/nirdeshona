import { z } from "zod";

import { normalizeText } from "@/lib/exam/dedupe";

/*
 * The AI question factory's pure parts: the draft shape the model must return, the rule checks every draft must
 * pass, the arithmetic recompute, and which drafts a second model verifies. No I/O here (tested in checks.test.ts).
 */

export const QGEN_TYPES = ["mcq_single", "true_false"] as const;
export type QgenType = (typeof QGEN_TYPES)[number];
export type Difficulty = "easy" | "medium" | "hard";
export type Mix = { easy: number; medium: number; hard: number };

/** One draft as the generator returns it. `calc` is an arithmetic expression whose value is the correct answer, when there is one. */
export const DraftSchema = z.object({
  type: z.enum(QGEN_TYPES).catch("mcq_single"),
  stem: z.string().trim(),
  options: z.array(z.coerce.string().trim()).default([]),
  correct: z.coerce.number().int().default(-1),
  answer: z.boolean().optional(), // true/false questions
  explanation: z.string().trim().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]).catch("medium"),
  calc: z.string().trim().max(200).nullish(),
  topic: z.string().trim().max(120).nullish(),
});
export type Draft = z.infer<typeof DraftSchema>;

/** The model's JSON → drafts (unknown fields ignored, broken items skipped). */
export function parseDrafts(data: unknown): Draft[] {
  const list = Array.isArray(data) ? data : Array.isArray((data as { questions?: unknown })?.questions) ? (data as { questions: unknown[] }).questions : [];
  const out: Draft[] = [];
  for (const item of list) {
    const r = DraftSchema.safeParse(item);
    if (!r.success) continue;
    const d = r.data;
    // True/false: the options are fixed ("true", "false"), the model says which.
    if (d.type === "true_false") {
      const correct = typeof d.answer === "boolean" ? (d.answer ? 0 : 1) : d.correct === 0 || d.correct === 1 ? d.correct : -1;
      out.push({ ...d, options: ["true", "false"], correct });
    } else out.push(d);
  }
  return out;
}

const TRAPS = [
  /all of the above/i,
  /none of the above/i,
  /both\s+\(?[a-d]\)?\s+and\s+\(?[a-d]\)?/i,
  /উপরের\s*সব/,
  /উপরের\s*কোনোটি/,
  /কোনোটিই\s*নয়/,
  /সবগুলো(ই)?\s*(সঠিক|ঠিক)/,
  /[কখগঘ]\s*ও\s*[কখগঘ]\s*উভয়/,
];

const BANGLA = /[ঀ-৿]/g;
const LETTERS = /[\p{L}]/gu;

/** Share of letters in Bengali script (null when there are too few letters to tell, e.g. a sum). */
export function banglaShare(text: string): number | null {
  const letters = text.match(LETTERS)?.length ?? 0;
  if (letters < 6) return null;
  return (text.match(BANGLA)?.length ?? 0) / letters;
}

/**
 * A safe arithmetic evaluator: numbers (ASCII or Bangla digits), + − × ÷ * / ^ %, parentheses and sqrt().
 * Anything else → null. Used to recompute numeric answers instead of trusting the model.
 */
export function evalArithmetic(expr: string): number | null {
  const src = toAsciiDigits(expr)
    .replace(/[×xX]/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–]/g, "-")
    .replace(/,/g, "")
    .replace(/\s+/g, "");
  if (!src || src.length > 200 || !/^[0-9.+\-*/^%()a-z]+$/.test(src)) return null;
  let i = 0;
  const peek = () => src[i];
  const num = (): number | null => {
    if (src.startsWith("sqrt(", i)) {
      i += 4;
      const v = paren();
      return v === null || v < 0 ? null : Math.sqrt(v);
    }
    if (peek() === "(") return paren();
    if (peek() === "-") {
      i++;
      const v = power();
      return v === null ? null : -v;
    }
    const m = /^\d+(\.\d+)?|^\.\d+/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    let v = Number(m[0]);
    if (peek() === "%") {
      i++;
      v /= 100;
    }
    return v;
  };
  const paren = (): number | null => {
    if (peek() !== "(") return null;
    i++;
    const v = sum();
    if (v === null || peek() !== ")") return null;
    i++;
    return v;
  };
  const power = (): number | null => {
    const base = num();
    if (base === null) return null;
    if (peek() === "^") {
      i++;
      const exp = power();
      return exp === null ? null : base ** exp;
    }
    return base;
  };
  const product = (): number | null => {
    let v = power();
    while (v !== null && (peek() === "*" || peek() === "/")) {
      const op = src[i++];
      const r = power();
      if (r === null || (op === "/" && r === 0)) return null;
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const sum = (): number | null => {
    let v = product();
    while (v !== null && (peek() === "+" || peek() === "-")) {
      const op = src[i++];
      const r = product();
      if (r === null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const v = sum();
  return v !== null && i === src.length && Number.isFinite(v) ? v : null;
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

/** The number an option states ("৪২ টাকা", "3.5 cm", "1/4", "-2"), or null when it is not one number. */
export function optionNumber(text: string): number | null {
  const s = toAsciiDigits(text).replace(/,/g, "").trim();
  const frac = /^(-?\d+)\s*\/\s*(\d+)(?:\s*\D{0,12})?$/.exec(s);
  if (frac) return Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2]);
  const m = /^(-?\d+(?:\.\d+)?)\s*(%|[^\d\s.]{0,12}(\s[^\d\s.]{1,12})?)?$/u.exec(s);
  return m ? Number(m[1]) : null;
}

export type CheckResult = {
  /** Problems that drop the draft (it is never saved). */
  problems: string[];
  /** Notes that keep it but send it to a person (status review). */
  flags: string[];
  /** Checks that passed, stored with the question. */
  passed: string[];
};

/** Every rule a draft must pass before it is saved. */
export function checkDraft(d: Draft, language: "bn" | "en"): CheckResult {
  const problems: string[] = [];
  const flags: string[] = [];
  const passed: string[] = [];
  if (d.stem.length < 10) problems.push("stem_too_short");
  else if (d.stem.length > 1200) problems.push("stem_too_long");
  else passed.push("stem_length");

  if (d.type === "mcq_single") {
    if (d.options.length !== 4) problems.push("not_4_options");
    else if (d.options.some((o) => !o || o.length > 300)) problems.push("option_length");
    else if (new Set(d.options.map((o) => normalizeText(o))).size !== 4) problems.push("options_not_distinct");
    else passed.push("four_distinct_options");
    if (d.options.some((o) => TRAPS.some((t) => t.test(o)))) problems.push("all_none_of_the_above");
    else passed.push("no_trap_options");
  }
  if (d.correct < 0 || d.correct >= d.options.length) problems.push("no_single_correct");
  else passed.push("one_correct");
  if (d.explanation.length < 5) problems.push("no_explanation");
  else if (d.explanation.length > 2000) problems.push("explanation_too_long");
  else passed.push("explanation");

  const share = banglaShare(d.stem);
  if (share !== null) {
    if (language === "bn" && share < 0.4) problems.push("wrong_language");
    else if (language === "en" && share > 0.2) problems.push("wrong_language");
    else passed.push("language");
  }

  if (d.calc) {
    const value = evalArithmetic(d.calc);
    const stated = d.correct >= 0 ? optionNumber(d.options[d.correct] ?? "") : null;
    if (value === null || stated === null) flags.push("calc_unreadable");
    else if (Math.abs(value - stated) > 1e-6 * Math.max(1, Math.abs(value))) problems.push("answer_mismatch");
    else passed.push("answer_recomputed");
  }
  return { problems, flags, passed };
}

/** Easy questions are verified by a second model at this rate; medium, hard and computed ones always. */
export const EASY_VERIFY_RATE = 0.3;

export function needsVerify(d: Draft, flags: string[], rand: () => number = Math.random): boolean {
  if (d.difficulty !== "easy" || d.calc || flags.length) return true;
  return rand() < EASY_VERIFY_RATE;
}

/** Difficulty for each question of a job, spread by the mix (percentages) and interleaved: e/m/h/m/e… */
export function difficultyPlan(count: number, mix: Mix): Difficulty[] {
  const total = mix.easy + mix.medium + mix.hard || 1;
  const share: Record<Difficulty, number> = { easy: mix.easy / total, medium: mix.medium / total, hard: mix.hard / total };
  const given: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  const plan: Difficulty[] = [];
  for (let n = 0; n < count; n++) {
    // The level furthest behind its share so far goes next.
    const behind = (k: Difficulty) => (n + 1) * share[k] - given[k];
    const next = (["medium", "easy", "hard"] as Difficulty[]).reduce((best, k) => (behind(k) > behind(best) ? k : best));
    given[next]++;
    plan.push(next);
  }
  return plan;
}

/** The verifier's answer for one draft. */
export const VerdictSchema = z.object({
  n: z.coerce.number().int(),
  answer: z.coerce.number().int().default(-1),
  confidence: z.coerce.number().min(0).max(1).catch(0),
  issues: z.array(z.coerce.string()).catch([]),
});
export type VerifierAnswer = z.infer<typeof VerdictSchema>;

export function parseVerdicts(data: unknown): VerifierAnswer[] {
  const list = Array.isArray(data) ? data : Array.isArray((data as { answers?: unknown })?.answers) ? (data as { answers: unknown[] }).answers : [];
  return list.flatMap((x) => {
    const r = VerdictSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
}

export type Verdict = "agree" | "disagree" | "unsure" | "skipped" | "none";

/** Agreement is the verifier picking the same answer, sure of it, with no issues. Only that (or a sampled-out easy one) is ai_checked. */
export function judge(d: Draft, v: VerifierAnswer | undefined, verified: boolean): { verdict: Verdict; confidence: number | null; notes: string | null } {
  if (!verified) return { verdict: "skipped", confidence: null, notes: null };
  if (!v) return { verdict: "none", confidence: null, notes: "The verifier gave no answer for this question." };
  const notes = v.issues.filter(Boolean).join("; ").slice(0, 1000) || null;
  if (v.answer !== d.correct) {
    const picked = v.answer >= 0 && v.answer < d.options.length ? `"${d.options[v.answer]}"` : "no option";
    return { verdict: "disagree", confidence: v.confidence, notes: `Verifier chose ${picked}.${notes ? ` ${notes}` : ""}` };
  }
  if (v.confidence < 0.7 || notes) return { verdict: "unsure", confidence: v.confidence, notes };
  return { verdict: "agree", confidence: v.confidence, notes: null };
}
