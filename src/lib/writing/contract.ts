import { INTEGER, list, NUMBER, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";

import { MISTAKES, totalMarks, type Feedback, type WritingInput, type WritingLang } from "./rules";

export type WritingCtx = { lang: WritingLang; input: WritingInput };

/** The marks as the model wrote them; null when the reply is no JSON object. */
function marksIn(text: string): { got: number; max: number }[] | null {
  try {
    const c = (JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, "").trim()) as { criteria?: unknown })?.criteria;
    return Array.isArray(c) ? c.map((x) => ({ got: Number(x?.got), max: Number(x?.max) })) : [];
  } catch {
    return null;
  }
}

export const WRITING_CONTRACT: Contract<Feedback, WritingCtx> = {
  id: "writing.v2",
  budget: "writing",
  temperature: 0.2,
  maxOutputTokens: (ctx) => (totalMarks(ctx.input.parts) > 5 ? 3600 : 2400),
  schema: shape({
    verdict: STRING,
    strengths: list(STRING),
    criteria: list(shape({ part: INTEGER, name: STRING, max: NUMBER, got: NUMBER, quote: STRING, advice: STRING })),
    improve: list(STRING),
    mistakes: list({ type: "string", enum: [...MISTAKES] }),
    sample: STRING,
  }),
  check(value, ctx, text) {
    const { input } = ctx;
    const raw = marksIn(text);
    if (!value)
      return !raw ? [] : [
        {
          code: "criteria",
          say: input.criteria?.length
            ? `Return exactly the ${input.criteria.length} given criteria, in order, with every field filled in.`
            : `The criteria's max values must add up to ${input.parts.length > 1 ? `the marks of each part (${input.parts.map((p, i) => `part ${i}: ${p.marks}`).join(", ")})` : totalMarks(input.parts)}, and every field must be there.`,
        },
      ];
    // The sample of an English question is in English on the Bangla site too: only the feedback's language is checked.
    const out: Problem[] = textProblems([value.verdict, ...value.strengths, ...value.improve, ...value.criteria.map((c) => c.advice)].join("\n"), [ctx.lang]);
    if (!input.key) out.push(...textProblems(value.sample, []));
    // The parser holds each mark inside its range; one outside it means the model used another scale.
    if (raw?.some((c) => c.got < 0 || c.got > c.max + 0.01)) out.push({ code: "score", say: "`got` can never be more than the criterion's `max`." });
    const earned = value.criteria.filter((c) => c.got > 0);
    if (earned.length && earned.every((c) => !c.quote)) out.push({ code: "quote", say: "Copy each quote letter by letter from the student's answer.", minor: true });
    if (value.score < value.marks && !value.improve.length) out.push({ code: "improve", say: "Marks were lost: say in `improve` what to do better.", minor: true });
    if (!input.key && !value.sample) out.push({ code: "sample", say: "Write the sample answer.", minor: true });
    return out;
  },
};
