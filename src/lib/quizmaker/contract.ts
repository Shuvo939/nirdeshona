import { INTEGER, list, shape, STRING, textProblems, type Contract, type Problem } from "@/lib/ai/contract";
import { checkDraft, optionNumber, parseDrafts } from "@/lib/qgen/checks";

import { MIN_GOOD, type QuizLang, type QuizQuestion } from "./rules";

export type QuizCtx = { lang: QuizLang; count: number };

/** Two options that are the same bare number ("0.5" and "1/2"): the question has two right answers, or two wrong ones alike. */
export function sameValue(options: string[]): boolean {
  const values = options.filter((o) => /^[\s\d০-৯.,/−-]+$/.test(o)).map(optionNumber).filter((n): n is number => n !== null);
  return new Set(values).size !== values.length;
}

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
};

export const QUIZ_CONTRACT: Contract<QuizQuestion[], QuizCtx> = {
  id: "quizmaker.v1",
  budget: "quizmaker",
  temperature: 0.4,
  maxOutputTokens: (ctx) => (ctx.count > 5 ? 3500 : 2000),
  schema: shape({
    questions: list(shape({ type: { type: "string", enum: ["mcq_single"] }, stem: STRING, options: list(STRING), correct: INTEGER, explanation: STRING, difficulty: { type: "string", enum: ["easy", "medium", "hard"] } })),
  }),
  tidy(questions, ctx) {
    const seen = new Set<string>();
    const good = questions.filter((q) => {
      const key = q.stem.normalize("NFC").toLowerCase().replace(/[\s।?.]+/g, " ").trim();
      if (seen.has(key) || sameValue(q.options)) return false;
      seen.add(key);
      return true;
    });
    return good.length < Math.min(MIN_GOOD, ctx.count) ? null : good;
  },
  check(value, ctx, text) {
    if (value) return textProblems(value.map((q) => [q.stem, ...q.options, q.explanation].join("\n")).join("\n"), [ctx.lang]);
    let data: unknown;
    try {
      data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch {
      return [];
    }
    if (Array.isArray((data as { questions?: unknown })?.questions) && !(data as { questions: unknown[] }).questions.length) {
      return [{ code: "nothing", say: "There were no questions.", stop: true }];
    }
    const codes = new Set(parseDrafts(data).flatMap((d) => checkDraft(d, ctx.lang).problems));
    const out: Problem[] = [{ code: "few", say: `Too few usable questions. Write ${ctx.count} different ones, each with exactly one right answer among 4 different options.` }];
    for (const c of codes) if (SAY[c]) out.push({ code: c, say: SAY[c] });
    return out;
  },
};
