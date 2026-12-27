import { list, NUMBER, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";

import type { Feedback, WritingLang } from "./rules";

export type WritingCtx = { lang: WritingLang; marks: number };

export const WRITING_CONTRACT: Contract<Feedback, WritingCtx> = {
  id: "writing.v1",
  budget: "writing",
  temperature: 0.2,
  maxOutputTokens: () => 1200,
  schema: shape({ score: NUMBER, verdict: STRING, strengths: list(STRING), improve: list(STRING), points: list(STRING) }),
  check(value, ctx, text) {
    if (!value) return [];
    const out: Problem[] = textProblems([value.verdict, ...value.strengths, ...value.improve, ...value.points].join("\n"), [ctx.lang]);
    // The parser holds the mark inside the range; a mark outside it means the model used another scale.
    const raw = Number(/"score"\s*:\s*"?(-?\d+(?:\.\d+)?)/.exec(text)?.[1] ?? value.score);
    if (raw < 0 || raw > ctx.marks) out.push({ code: "score", say: `The score must be out of ${ctx.marks}.` });
    if (value.score < ctx.marks && !value.improve.length) out.push({ code: "improve", say: "Marks were lost: say in `improve` what to do better.", minor: true });
    return out;
  },
};
