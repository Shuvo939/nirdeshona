import { answerLangs, INTEGER, list, numbersIn, shape, STRING, textProblems, wordCount, type Contract, type Problem } from "@/lib/ai/contract";
import { normalizeText, toAsciiDigits } from "@/lib/grading/normalize";
import { smallTalk } from "@/lib/help/agent-core";

import type { Chunk, PdfLang } from "./rules";

export const WORDS_MAX = 250;

const LIST = String.raw`(\d+(?:\s*(?:[-–,&]|ও|এবং|and)\s*\d+)*)(?!\d|\s*(?:টি|টা))`;
const MENTIONS = [new RegExp(String.raw`(?:\bpp?\.\s*|\bpages?\s+|পৃষ্ঠা\s*|পাতা\s*|পৃ\.\s*)(?:নং\s*|নম্বর\s*)?${LIST}`, "gi"), /(\d+)\s*(?:নং|নম্বর)\s*(?:পৃষ্ঠা|পাতা)/g];

/** Page numbers the answer names: "(p. 12)", "pages 3-5", "পৃষ্ঠা ৪ ও ৬", "৪ নম্বর পৃষ্ঠা". */
export function pagesNamed(answer: string): number[] {
  const text = toAsciiDigits(answer);
  return [...new Set(MENTIONS.flatMap((re) => [...text.matchAll(re)].flatMap((m) => m[1].match(/\d+/g)!.map(Number))))];
}

const MISSING = [" নেই ", " পাইনি", " পাওয়া যায়নি", " পাওয়া যাচ্ছে না", " পাওয়া যায় না", " বলা হয়নি", " বলা নেই", " উল্লেখ হয়নি", " উল্লেখ করা হয়নি", " দেওয়া হয়নি", " লেখা হয়নি", " আলোচনা করা হয়নি", " not in ", " isn t in ", " aren t in ", " not mentioned", " not found", " not covered", " not given", " not included", ...["say", "mention", "cover", "contain", "include", "have", "explain", "discuss", "give"].flatMap((v) => [` doesn t ${v}`, ` don t ${v}`, ` does not ${v}`, ` do not ${v}`]), " couldn t find", " no information", " no mention"].map((p) => {
  const n = normalizeText(p);
  return p.endsWith(" ") ? ` ${n} ` : ` ${n}`;
});
/** Says plainly that the excerpts don't have it. */
export function saysMissing(answer: string): boolean {
  const t = ` ${normalizeText(answer)} `;
  return MISSING.some((p) => t.includes(p));
}

export type PdfCtx = { lang: PdfLang; question: string; chunks: Chunk[] };

export const PDF_CONTRACT: Contract<{ answer: string; pages: number[] }, PdfCtx> = {
  id: "pdf.v2",
  budget: "pdf",
  temperature: 0.3,
  maxOutputTokens: () => 1000,
  schema: shape({ answer: STRING, pages: list(INTEGER) }),
  check(value, ctx) {
    if (!value) return [];
    const { answer, pages } = value;
    const out: Problem[] = textProblems(answer, answerLangs(ctx.lang, ctx.question));
    const named = pagesNamed(answer);
    const sent = new Set(ctx.chunks.map((c) => c.page));
    // A page the excerpts themselves point to ("see page 45") may be repeated.
    const quoted = numbersIn(`${ctx.question}\n${ctx.chunks.map((c) => c.text).join("\n")}`);
    if (named.some((n) => !sent.has(n) && !quoted.has(String(n)))) out.push({ code: "page", say: `It names a page that wasn't sent. The excerpts are from these pages only: ${[...sent].join(", ")}.` });
    if (!pages.length && !named.length && !saysMissing(answer) && !smallTalk(ctx.question)) {
      out.push({ code: "uncited", say: "It names no page. Give the pages the answer comes from, or say plainly that the excerpts don't have it." });
    }
    if (wordCount(answer) > WORDS_MAX) out.push({ code: "long", say: `Keep it under ${WORDS_MAX} words.`, minor: true });
    return out;
  },
};
