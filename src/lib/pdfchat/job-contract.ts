import { answerLangs, INTEGER, list, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";

import { isPageJob, type JobValue, type PdfJob } from "./jobs";
import type { Chunk, PdfLang } from "./rules";

export type JobCtx = { job: PdfJob; lang: PdfLang; chunks: Chunk[] };

export const PDF_JOB_CONTRACT: Contract<JobValue, JobCtx> = {
  id: "pdfjob.v2",
  budget: "pdf",
  temperature: 0.2,
  maxOutputTokens: (ctx) => (isPageJob(ctx.job) ? 3500 : 2000),
  schema: shape({ answer: STRING, items: list(shape({ front: STRING, back: STRING, page: INTEGER })), pages: list(INTEGER) }),
  check(value, ctx) {
    if (!value) return [];
    const text = [value.answer, ...value.items.map((i) => `${i.front}\n${i.back}`)].join("\n");
    const source = ctx.chunks.map((c) => c.text).join("\n");
    // A translation goes to the other language; the terms of an English book stay English.
    const out: Problem[] = textProblems(text, ctx.job === "translate" || ctx.job === "terms" ? [] : answerLangs(ctx.lang, source));
    if (isPageJob(ctx.job) && !value.pages.length && value.items.length) out.push({ code: "uncited", say: "Give the page of each item, from the excerpts.", minor: true });
    return out;
  },
};
