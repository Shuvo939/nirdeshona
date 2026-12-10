import "server-only";

import { and, asc, desc, eq, ilike, inArray, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { answerKeys, examQuestions, exams, questionOptions, questions, subjects } from "@/lib/db/schema";

import { bankToChild, CONVERTIBLE, setSource } from "./from-bank";

/*
 * Bank questions a teacher may turn into a practice exercise. Exercises show answers in the
 * browser, so a question in a scheduled or open live exam (or a BCS-rules exam, whose results wait
 * 24 h) is never offered: its answer must not reach readers before that exam is over. Practice
 * exams already show answers after each try, so their questions may be reused.
 */
const usable = and(
  eq(questions.status, "active"),
  isNull(questions.parentId),
  inArray(questions.type, [...CONVERTIBLE]),
  sql`not exists (select 1 from ${examQuestions} eq join ${exams} e on e.id = eq.exam_id where eq.question_id = ${questions.id} and e.status in ('scheduled', 'open') and (e.mode = 'live' or e.preset = 'bcs'))`,
);

export type BankPick = { id: string; type: string; stem: string; subject: string | null };

export async function searchBankForExercise(q: string, limit = 30): Promise<BankPick[]> {
  const term = q.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  return db
    .select({ id: questions.id, type: questions.type, stem: questions.stem, subject: subjects.nameEn })
    .from(questions)
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(and(usable, term ? ilike(questions.stem, `%${term}%`) : undefined))
    .orderBy(desc(questions.updatedAt))
    .limit(limit);
}

/** Question-set source for the chosen questions, in the order given; unusable ones are skipped. */
export async function bankSource(ids: string[]): Promise<{ source: string; used: number; skipped: number }> {
  if (!ids.length) return { source: "", used: 0, skipped: 0 };
  const [rows, opts, keys] = await Promise.all([
    db.select({ id: questions.id, type: questions.type, stem: questions.stem }).from(questions).where(and(usable, inArray(questions.id, ids))),
    db
      .select({ questionId: questionOptions.questionId, text: questionOptions.text, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, ids))
      .orderBy(asc(questionOptions.sort)),
    db.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)),
  ]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const children = ids.flatMap((id) => {
    const r = byId.get(id);
    if (!r) return [];
    const k = keys.find((x) => x.questionId === id);
    const child = bankToChild({
      type: r.type,
      stem: r.stem,
      options: opts.filter((o) => o.questionId === id),
      key: k ? { accepted: k.accepted, numericValue: k.numericValue, tolerance: k.tolerance } : null,
    });
    return child ? [child] : [];
  });
  return { source: setSource(children), used: children.length, skipped: ids.length - children.length };
}
