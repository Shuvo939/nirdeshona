import { answerLangs, codeProblems, INTEGER, list, prose, shape, STRING, textProblems, type Contract, type Lang, type Problem } from "@/lib/ai/contract";

import type { Passage, TutorLang } from "./rules";

export type TutorCtx = { lang: TutorLang; question: string; passages: Passage[] };

/** Addresses in the running text that aren't among the sources or in the question. */
export function strayLinks(answer: string, known: string): string[] {
  const text = answer.replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`/g, " ");
  return [...text.matchAll(/\]\(\s*([^)\s]+)[^)]*\)|(https?:\/\/[^\s)\]]+)/g)].map((m) => (m[1] ?? m[2]).replace(/[.,;।]+$/, "")).filter((u) => !known.includes(u.replace(/^https?:\/\/(?:www\.)?nirdeshona\.com(?=\/)/, "")));
}

export const TUTOR_CONTRACT: Contract<{ answer: string; sources: number[] }, TutorCtx> = {
  id: "tutor.v3",
  budget: "tutor",
  temperature: 0.4,
  maxOutputTokens: () => 1400,
  schema: shape({ answer: STRING, sources: list(INTEGER) }),
  check(value, ctx) {
    if (!value) return [];
    const out: Problem[] = [...textProblems(value.answer, answerLangs(ctx.lang, ctx.question)), ...codeProblems(value.answer, undefined, ctx.question)];
    const marks = [...prose(value.answer).matchAll(/(?<=^|[\s.,;:!?।)])\[(\d{1,2})\](?!\()/g)].map((m) => Number(m[1]));
    if (marks.some((n) => n < 1 || n > ctx.passages.length)) out.push({ code: "source", say: ctx.passages.length ? `It cites a source that doesn't exist. There are ${ctx.passages.length} sources, numbered from 1.` : "It cites a source, but none was given. Cite nothing." });
    const known = `${ctx.question}\n${ctx.passages.map((p) => `${p.path}\n${p.text}`).join("\n")}`;
    if (strayLinks(value.answer, known).length) out.push({ code: "link", say: "Remove every link or web address that isn't in the sources." });
    return out;
  },
};

export type IctCtx = { question: string; /** Language of the code on screen, when code was sent. */ code?: string };

/** The course tutor answers in Bangla, or in English when asked in English. */
const ictLangs = (question: string): Lang[] => (/[ঀ-৿]/.test(question) || !/\p{L}/u.test(question) ? ["bn"] : []);

export const ICT_TUTOR_CONTRACT: Contract<string, IctCtx> = {
  id: "ict-tutor.v3",
  budget: "tutor",
  temperature: 0.3,
  maxOutputTokens: () => 1600,
  schema: shape({ answer: STRING }),
  check(value, ctx) {
    if (!value) return [];
    const out: Problem[] = [...textProblems(value, ictLangs(ctx.question)), ...codeProblems(value, ctx.code, ctx.question)];
    if (strayLinks(value, ctx.question).length) out.push({ code: "link", say: "Remove the links and web addresses; show an example address as `code`." });
    return out;
  },
};
