import { list, shape, STRING, type Contract } from "@/lib/ai/contract";

import { MISTAKES, readFeedback, type Feedback, type WritingInput, type WritingLang } from "./rules";

export type WritingCtx = { lang: WritingLang; input: WritingInput };

export const WRITING_CONTRACT: Contract<Feedback, WritingCtx> = {
  id: "writing.v3",
  budget: "writing",
  // The same answer should get the same verdicts.
  temperature: 0,
  maxOutputTokens: (ctx) => Math.min(7000, 1000 + ctx.input.checks.length * 250),
  schema: shape({
    checks: list(shape({ id: STRING, evidence: STRING, verdict: { type: "string", enum: ["met", "partial", "not_met"] }, reason: STRING })),
    verdict: STRING,
    strengths: list(STRING),
    improve: list(STRING),
    mistakes: list({ type: "string", enum: [...MISTAKES] }),
  }),
  check: (_, ctx, text) => readFeedback(text, ctx.input, ctx.lang).problems,
};
