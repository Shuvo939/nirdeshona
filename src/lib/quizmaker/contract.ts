import { INTEGER, list, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";
import { optionNumber } from "@/lib/qgen/checks";

import { KINDS, MIN_GOOD, rawQuestions, readQuestion, type QuizLang, type QuizQuestion } from "./rules";

export type QuizCtx = { lang: QuizLang; count: number; /** Questions asked before from the same text. */ avoid?: string[] };

/** Two options that are the same bare number ("0.5" and "1/2"): the question has two right answers, or two wrong ones alike. */
export function sameValue(options: string[]): boolean {
  const values = options.filter((o) => /^[\s\d০-৯.,/−-]+$/.test(o)).map(optionNumber).filter((n): n is number => n !== null);
  return new Set(values).size !== values.length;
}

const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/[\s।?.]+/g, " ").trim();

const SAY: Record<string, string> = {
  stem_too_short: "Write each question as a full sentence.",
  stem_too_long: "Shorten the long questions.",
  not_4_options: "Give exactly 4 options.",
  option_length: "No empty or very long options.",
  options_not_distinct: "The 4 options must all be different.",
  all_none_of_the_above: "No 'all/none of the above' or 'both' options.",
  no_single_correct: "`correct` must be the index (0-3) of the one right option.",
  no_explanation: "Give every question an explanation.",
  explanation_too_long: "Shorten the explanations.",
  wrong_language: "Write the questions in the language asked for.",
  no_accept: "Typed questions need their answer in `accept`.",
  one_gap: "A fill question has exactly one gap, written ____.",
  long_gap: "The missing part of a fill question is 1 to 3 words.",
};

export const QUIZ_CONTRACT: Contract<QuizQuestion[], QuizCtx> = {
  id: "quizmaker.v2",
  budget: "quizmaker",
  temperature: 0.4,
  maxOutputTokens: (ctx) => (ctx.count > 5 ? 4500 : 2500),
  schema: shape({
    questions: list(shape({ kind: { type: "string", enum: [...KINDS] }, stem: STRING, options: list(STRING), correct: INTEGER, accept: list(STRING), explanation: STRING, line: STRING })),
  }),
  tidy(questions, ctx) {
    const seen = new Set((ctx.avoid ?? []).map(plain));
    const good = questions.filter((q) => {
      const key = plain(q.stem);
      if (seen.has(key) || (q.kind === "mcq" && sameValue(q.options))) return false;
      seen.add(key);
      return true;
    });
    return good.length < Math.min(MIN_GOOD, ctx.count) ? null : good;
  },
  check(value, ctx, text) {
    if (value) return textProblems(value.map((q) => [q.stem, ...(q.kind === "mcq" ? q.options : q.accept), q.explanation].join("\n")).join("\n"), [ctx.lang]);
    const raw = rawQuestions(text);
    if (!raw) return [];
    if (!raw.length) return [{ code: "nothing", say: "There were no questions.", stop: true }];
    const codes = new Set(raw.flatMap((q) => ((r) => ("problems" in r ? r.problems : []))(readQuestion(q, ctx.lang, ""))));
    const out: Problem[] = [{ code: "few", say: `Too few usable questions. Write ${ctx.count} different ones, each with exactly one right answer.` }];
    for (const c of codes) if (SAY[c]) out.push({ code: c, say: SAY[c] });
    return out;
  },
};
