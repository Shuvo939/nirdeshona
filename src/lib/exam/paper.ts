import "server-only";

import { and, asc, desc, eq, inArray, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { sketch, type Sketch } from "./alike";
import { examQuestions, exams, questionOptions, questions, rubrics, type QuestionDisplay } from "@/lib/db/schema";

/*
 * The question paper of one exam, kept in memory for a minute per Worker isolate.
 * When thousands of students start or reload the same live exam, each isolate reads the paper
 * from Postgres once instead of once per student. It is server memory only; the options carry no correctness (no isCorrect,
 * no answer keys, no rubrics) — those are read only when an attempt is graded.
 * Questions in an exam that has attempts are locked (see actions/exams.ts), so a short cache is safe.
 */

const TTL_MS = 60_000;
const MAX_ENTRIES = 100;

export type PaperQuestion = {
  id: string;
  type: (typeof questions.$inferSelect)["type"];
  stem: string;
  display: QuestionDisplay | null;
  marks: number;
  partLabel: string | null;
  parentId: string | null;
  topic: string | null;
  negativeMarks: number;
  /** The question's own language: option letters and gap labels follow it (ক/খ or a/b). */
  language: string;
};

export type Paper = {
  exam: typeof exams.$inferSelect;
  /** Top-level questions in exam order, with the exam's marks override. */
  top: { id: string; marks: number; override: number | null; type: PaperQuestion["type"]; section: number | null }[];
  /** What each top-level question says, for drawing sets without repeats (server only). */
  sketches: Map<string, Sketch>;
  /** Parts of stimulus questions, in order. */
  children: { id: string; parentId: string; marks: number }[];
  questions: Map<string, PaperQuestion>;
  /** Options in display order, without correctness. matchKey stays on the server (matching choices). */
  options: Map<string, { id: string; text: string; matchKey: string | null }[]>;
  /** The current rubric (its id only) of each question the AI may mark; an attempt keeps the one it started with. */
  rubrics: Map<string, string>;
};

const cache = new Map<string, { at: number; paper: Paper | null }>();

export async function getPaper(examId: string): Promise<Paper | null> {
  const hit = cache.get(examId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.paper;
  const paper = await loadPaper(examId);
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(examId, { at: Date.now(), paper });
  return paper;
}

/** Drop a cached paper (after an admin changes the exam in this isolate). Other isolates expire within a minute. */
export function forgetPaper(examId?: string) {
  if (examId) cache.delete(examId);
  else cache.clear();
}

async function loadPaper(examId: string): Promise<Paper | null> {
  const [exam] = await db.select().from(exams).where(eq(exams.id, examId));
  if (!exam) return null;
  const top = await db
    .select({ id: questions.id, marks: questions.marks, override: examQuestions.marksOverride, type: questions.type, section: examQuestions.section })
    .from(examQuestions)
    .innerJoin(questions, eq(questions.id, examQuestions.questionId))
    .where(eq(examQuestions.examId, examId))
    .orderBy(asc(examQuestions.sort));
  const topIds = top.map((q) => q.id);
  const rows = topIds.length
    ? await db
        .select({
          id: questions.id,
          type: questions.type,
          stem: questions.stem,
          display: questions.display,
          marks: questions.marks,
          partLabel: questions.partLabel,
          parentId: questions.parentId,
          topic: questions.topic,
          negativeMarks: questions.negativeMarks,
          language: questions.language,
          sort: questions.sort,
        })
        .from(questions)
        .where(or(inArray(questions.id, topIds), inArray(questions.parentId, topIds)))
        .orderBy(asc(questions.sort))
    : [];
  const ids = rows.map((r) => r.id);
  const opts = ids.length
    ? await db
        .select({ id: questionOptions.id, questionId: questionOptions.questionId, text: questionOptions.text, matchKey: questionOptions.matchKey, right: questionOptions.isCorrect })
        .from(questionOptions)
        .where(inArray(questionOptions.questionId, ids))
        .orderBy(asc(questionOptions.sort))
    : [];

  const marked = ids.length
    ? await db
        .selectDistinctOn([rubrics.questionId], { questionId: rubrics.questionId, id: rubrics.id })
        .from(rubrics)
        .innerJoin(questions, eq(questions.id, rubrics.questionId))
        .where(and(inArray(rubrics.questionId, ids), inArray(questions.evaluation, ["ai", "hybrid"])))
        .orderBy(rubrics.questionId, desc(rubrics.version))
    : [];

  // The right answers are used for the comparison here and not kept in the options below.
  const rightOf = new Map<string, string[]>();
  for (const o of opts) if (o.right) rightOf.set(o.questionId, [...(rightOf.get(o.questionId) ?? []), o.text]);
  const topSet = new Set(topIds);
  const options = new Map<string, { id: string; text: string; matchKey: string | null }[]>();
  for (const o of opts) {
    const list = options.get(o.questionId) ?? [];
    list.push({ id: o.id, text: o.text, matchKey: o.matchKey });
    options.set(o.questionId, list);
  }
  return {
    exam,
    top: top.map((t) => ({ id: t.id, marks: Number(t.marks), override: t.override == null ? null : Number(t.override), type: t.type, section: t.section })),
    sketches: new Map(rows.filter((r) => topSet.has(r.id)).map((r) => [r.id, sketch({ stem: r.stem, answers: rightOf.get(r.id) })])),
    children: rows.filter((r) => r.parentId && topIds.includes(r.parentId)).map((r) => ({ id: r.id, parentId: r.parentId!, marks: Number(r.marks) })),
    questions: new Map(rows.map((r) => [r.id, { ...r, marks: Number(r.marks), negativeMarks: Number(r.negativeMarks) }])),
    options,
    rubrics: new Map(marked.map((r) => [r.questionId, r.id])),
  };
}
