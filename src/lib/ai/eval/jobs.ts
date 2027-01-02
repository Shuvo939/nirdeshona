import { problemsOf, type Contract } from "@/lib/ai/contract";
import { COACH_CONTRACT } from "@/lib/coach/contract";
import { buildStats, coachPrompt, digest, parsePlan } from "@/lib/coach/rules";
import type { RubricCriterion } from "@/lib/db/schema";
import { buildChecksPrompt, CHECKS_PROMPT_VERSION, CHECKS_SCHEMA, checksOutputTokens, readChecks, scoreJudged, type CheckInput, type Judged } from "@/lib/grading/grade-v2";
import { scoreChecks, type CheckVerdict } from "@/lib/grading/checks";
import { parseAnswer as parseIct, systemPrompt as ictPrompt, userPrompt as ictUser } from "@/lib/ict/tutor-rules";
import { SUMMARY_CONTRACT } from "@/lib/notes/contract";
import { parseSummary, summaryPrompt } from "@/lib/notes/summary-rules";
import { PDF_CONTRACT } from "@/lib/pdfchat/contract";
import { parseReply as parsePdf, systemPrompt as pdfPrompt, userPrompt as pdfUser } from "@/lib/pdfchat/rules";
import { QUIZ_CONTRACT } from "@/lib/quizmaker/contract";
import { parseQuiz, systemPrompt as quizPrompt, userPrompt as quizUser } from "@/lib/quizmaker/rules";
import { ICT_TUTOR_CONTRACT, TUTOR_CONTRACT } from "@/lib/tutor/contract";
import { parseReply as parseTutor, systemPrompt as tutorPrompt, userPrompt as tutorUser } from "@/lib/tutor/rules";
import { WRITING_CONTRACT } from "@/lib/writing/contract";
import { readFeedback, systemPrompt as writingPrompt, userPrompt as writingUser, type WritingInput } from "@/lib/writing/rules";

import type { EvalJob } from "./engine";
import { MARKING_FIXTURES, type MarkingFixture } from "./fixtures-marking";
import { COACH_RESULTS, ICT_QUESTIONS, TEXTS } from "./fixtures-tools";
import type { Verdicts } from "./metrics";

/* The samples of every tool as ready requests, built with the tools' own prompts, parsers and checks. Pure. */

export const EVAL_TOOLS = ["marking", "pdf", "tutor", "ict-tutor", "summary", "quizmaker", "coach", "writing"] as const;
export type EvalTool = (typeof EVAL_TOOLS)[number];

/** Version of the prompt under test: a new one needs a new test. */
export const EVAL_VERSION: Record<EvalTool, string> = {
  marking: CHECKS_PROMPT_VERSION,
  pdf: PDF_CONTRACT.id,
  tutor: TUTOR_CONTRACT.id,
  "ict-tutor": ICT_TUTOR_CONTRACT.id,
  summary: SUMMARY_CONTRACT.id,
  quizmaker: QUIZ_CONTRACT.id,
  coach: COACH_CONTRACT.id,
  writing: WRITING_CONTRACT.id,
};

/* ------------------------------------------------------------------ marking */

export type MarkingJob = EvalJob<Judged> & { criteria: RubricCriterion[]; expected: Verdicts; expectedScore: number };

const LETTER: Record<string, CheckVerdict> = { "1": "met", "0": "not_met", p: "partial" };

export function markingJob(key: string, subject: string, input: CheckInput, expected: Verdicts): MarkingJob {
  return {
    key,
    subject,
    criteria: input.criteria,
    expected,
    expectedScore: scoreChecks(input.criteria, new Map(Object.entries(expected).map(([id, verdict]) => [id, { verdict }]))).score,
    request: { ...buildChecksPrompt(input), temperature: 0, maxOutputTokens: checksOutputTokens(input.criteria), schema: CHECKS_SCHEMA },
    read: (text) => {
      const r = readChecks(text, input);
      return r.ok ? { value: r.value, problems: [] } : { value: null, problems: r.problems };
    },
  };
}

/** The model's verdicts and mark on one sample. */
export const markOf = (job: MarkingJob, j: Judged) => ({ verdicts: Object.fromEntries(j.checks.map((c) => [c.id, c.verdict])) as Verdicts, score: scoreJudged(job.criteria, j).score });

export function fixtureInput(f: MarkingFixture, answer: string): CheckInput {
  const checks = f.checks.map((c, i) => ({ id: `c${i + 1}`, ...c }));
  return { language: f.language, stem: f.stem, modelAnswer: f.modelAnswer, keyPoints: [], criteria: [{ name: f.language === "en" ? "Answer" : "উত্তর", maxScore: checks.reduce((s, c) => s + c.marks, 0), checks }], answer };
}

export const markingFixtures = (): MarkingJob[] =>
  MARKING_FIXTURES.flatMap((f) => f.answers.map((x, i) => markingJob(`${f.id}-${i + 1}`, f.subject, fixtureInput(f, x.a), Object.fromEntries([...x.v].map((l, n) => [`c${n + 1}`, LETTER[l]])))));

/* ------------------------------------------------------------------ the learners' tools */

function toolJob<T, C>(key: string, subject: string, contract: Contract<T, C>, ctx: C, prompt: { system: string; user: string }, parse: (text: string) => T | null): EvalJob<T> {
  return {
    key,
    subject,
    request: { ...prompt, temperature: contract.temperature, maxOutputTokens: contract.maxOutputTokens(ctx), schema: contract.schema },
    read: (text) => {
      const parsed = parse(text);
      const value = parsed !== null && contract.tidy ? contract.tidy(parsed, ctx) : parsed;
      return { value, problems: problemsOf(contract, value, ctx, text) };
    },
  };
}

const PATHS = "/bn/education/notes/";

export function toolJobs(tool: Exclude<EvalTool, "marking">): EvalJob<unknown>[] {
  switch (tool) {
    case "pdf":
      return TEXTS.flatMap((x, i) => {
        // The page that answers, among pages that don't.
        const chunks = [x, TEXTS[(i + 3) % TEXTS.length], TEXTS[(i + 6) % TEXTS.length]].map((c, n) => ({ page: 4 + n * 3, text: c.text }));
        return [x.asked, x.missing].map((question, n) =>
          toolJob(`${x.id}-${n ? "missing" : "asked"}`, x.subject, PDF_CONTRACT, { lang: x.lang, question, chunks }, { system: pdfPrompt(x.lang, `${x.id}.pdf`, chunks), user: pdfUser(question, []) }, (t) => parsePdf(t, chunks.map((c) => c.page))),
        );
      });
    case "tutor":
      return TEXTS.flatMap((x) =>
        [true, false].map((found) => {
          const passages = found ? [{ title: x.title, path: PATHS + x.id, text: x.text }] : [];
          const question = found ? x.asked : x.missing;
          return toolJob(`${x.id}-${found ? "found" : "open"}`, x.subject, TUTOR_CONTRACT, { lang: x.lang, question, passages }, { system: tutorPrompt(x.lang, passages), user: tutorUser(question, []) }, (t) => parseTutor(t, passages.length));
        }),
      );
    case "ict-tutor":
      return ICT_QUESTIONS.map((q, i) => toolJob(`ict-${i + 1}`, "ict", ICT_TUTOR_CONTRACT, { question: q.question, code: q.code ? q.lang : undefined }, { system: ictPrompt(q.mode, null), user: ictUser(q) }, parseIct));
    case "summary":
      return TEXTS.flatMap((x) => (["bn", "en"] as const).map((lang) => toolJob(`${x.id}-${lang}`, x.subject, SUMMARY_CONTRACT, { lang, course: x.title, notes: x.text }, { system: summaryPrompt(lang, x.title), user: x.text }, parseSummary)));
    case "quizmaker":
      return TEXTS.flatMap((x) => ([5, 10] as const).map((count) => toolJob(`${x.id}-${count}`, x.subject, QUIZ_CONTRACT, { lang: x.lang, count }, { system: quizPrompt(x.lang, count), user: quizUser(x.text) }, (t) => parseQuiz(t, x.lang, count))));
    case "coach":
      return COACH_RESULTS.flatMap((r, i) => {
        const stats = buildStats(
          r.rows.map(([subject, chapter, answered, score, max, sec]) => ({ subjectId: subject, subject, chapterId: chapter, chapter, answered, score, max, timeMs: sec * 1000 * answered })),
          { score: r.recent[0], max: r.recent[1] },
          { score: r.earlier[0], max: r.earlier[1] },
        );
        return (["bn", "en"] as const).map((lang) => toolJob(`coach-${i + 1}-${lang}`, "general", COACH_CONTRACT, { lang, stats }, { system: coachPrompt(lang), user: `RESULTS:\n${digest(stats)}` }, parsePlan));
      });
    case "writing":
      return MARKING_FIXTURES.flatMap((f) =>
        f.answers.slice(0, 2).map((x, i) => {
          const checks = f.checks.map((c, n) => ({ id: `p1${String.fromCharCode(97 + n)}`, part: 0, ...c }));
          const input: WritingInput = { question: f.stem, parts: [{ label: "", answer: x.a, marks: checks.reduce((s, c) => s + c.marks, 0) }], level: "ssc", checks };
          return toolJob(`${f.id}-${i + 1}`, f.subject, WRITING_CONTRACT, { lang: f.language, input }, { system: writingPrompt(f.language, "ssc"), user: writingUser(input) }, (t) => readFeedback(t, input, f.language).value);
        }),
      );
  }
}
