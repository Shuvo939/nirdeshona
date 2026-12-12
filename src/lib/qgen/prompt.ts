import type { Difficulty, Draft, QgenType } from "./checks";

/*
 * Prompts for the AI question factory. Bump the version whenever the wording changes: every question stores the
 * version it was made with, so the pilot report can compare them.
 */

export const QGEN_PROMPT_VERSION = "qgen-v1";
export const VERIFY_PROMPT_VERSION = "qverify-v1";

export type GenContext = {
  level: string;
  subject: string;
  /** Syllabus path, e.g. "1st paper › Chapter 3: Motion". */
  node: string | null;
  language: "bn" | "en";
  types: QgenType[];
  difficulties: Difficulty[];
  instructions: string | null;
  /** Questions already in the bank for this node, so the model doesn't repeat them. */
  avoid: string[];
};

const LANG = {
  bn: "Bangla (Bengali script), the clear standard Bangla of Bangladeshi textbooks and board exams. Keep technical terms, formulas and English words as the textbooks print them.",
  en: "clear, plain English as used in Bangladeshi English-version textbooks and exams.",
};

export function generationPrompt(c: GenContext): { system: string; user: string } {
  const system = [
    "You write exam questions for Bangladeshi students (school, SSC/HSC, admission and job exams) for an education website.",
    `Write in ${LANG[c.language]}`,
    "Every question must be factually correct, unambiguous, answerable from the stated syllabus, and have exactly one correct answer.",
    "MCQ (type mcq_single): exactly 4 options, all plausible, all different, one correct. Never use 'all of the above', 'none of the above', 'both a and b' or their Bangla forms (উপরের সবগুলো, কোনোটিই নয়, ক ও খ উভয়).",
    "Do not put option letters (ক, খ, A, B) inside option text. Randomise which option is correct.",
    "True/false (type true_false): a clear statement that is plainly true or plainly false; give answer true or false; options are not needed.",
    "If the answer is computed (arithmetic, a formula with numbers), put the arithmetic expression that gives the correct option's value in calc using only numbers, + - * / ^ ( ) and sqrt(); otherwise calc is null.",
    "explanation: 1–3 sentences on why the answer is right, in the same language.",
    "Use Markdown only where needed ($…$ is not supported; write formulas in plain text like v = u + at).",
    'Reply with JSON only: {"questions":[{"type":"mcq_single"|"true_false","stem":"…","options":["…","…","…","…"],"correct":0-3,"answer":true|false,"explanation":"…","difficulty":"easy"|"medium"|"hard","calc":"…"|null,"topic":"…"}]}',
  ].join("\n");
  const list = c.difficulties.map((d, i) => `${i + 1}. ${d}, ${c.types[i % c.types.length]}`).join("\n");
  const user = [
    `Level: ${c.level}`,
    `Subject: ${c.subject}`,
    c.node ? `Syllabus part: ${c.node}` : "Syllabus part: the whole subject (spread the questions over its chapters)",
    c.instructions ? `Editor's note: ${c.instructions}` : "",
    "",
    `Write ${c.difficulties.length} new questions, in this order (difficulty, type):`,
    list,
    "Difficulty: easy = recall of one fact; medium = understanding or a one-step application; hard = several steps, analysis or a close distractor.",
    c.avoid.length ? `\nDo not repeat or rephrase these existing questions:\n${c.avoid.map((s) => `- ${s}`).join("\n")}` : "",
  ]
    .filter((l) => l !== "")
    .join("\n");
  return { system, user };
}

/** The verifier solves the questions on its own: it never sees the generator's answer. */
export function verificationPrompt(items: { n: number; d: Draft }[], subject: string, language: "bn" | "en"): { system: string; user: string } {
  const system = [
    `You check exam questions for ${subject} written for Bangladeshi students${language === "bn" ? " in Bangla" : ""}.`,
    "Solve each question yourself. Give the index (0-based) of the option you think is correct, how sure you are (0 to 1), and any issues:",
    "factual error, more than one correct option, no correct option, ambiguous or unclear wording, outside a school/exam syllabus, language errors.",
    "Leave issues empty when the question is fine. Be strict but do not invent problems.",
    'Reply with JSON only: {"answers":[{"n":1,"answer":0,"confidence":0.9,"issues":[]}]}',
  ].join("\n");
  const user = items
    .map(({ n, d }) => {
      const opts = d.type === "true_false" ? ["True", "False"] : d.options;
      return `${n}. ${d.stem}\n${opts.map((o, i) => `   ${i}) ${o}`).join("\n")}`;
    })
    .join("\n\n");
  return { system, user };
}

/**
 * Rough prices in US$ per million tokens (input, output) to estimate cost for the pilot report. They are list
 * prices, not the bill: a free tier costs nothing until it runs out. Unknown models use the fallback.
 */
const PRICES: { match: RegExp; inPerM: number; outPerM: number }[] = [
  { match: /gemini.*flash-lite/i, inPerM: 0.1, outPerM: 0.4 },
  { match: /gemini.*flash/i, inPerM: 0.3, outPerM: 2.5 },
  { match: /deepseek/i, inPerM: 0.28, outPerM: 0.42 },
  { match: /gpt-oss-120b/i, inPerM: 0.15, outPerM: 0.6 },
];
const FALLBACK = { inPerM: 0.5, outPerM: 1.5 };

export function estimateCost(model: string, inputTokens = 0, outputTokens = 0): number {
  const p = PRICES.find((x) => x.match.test(model)) ?? FALLBACK;
  return (inputTokens * p.inPerM + outputTokens * p.outPerM) / 1_000_000;
}
