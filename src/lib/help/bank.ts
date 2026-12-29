import "server-only";

import { and, asc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { answerKeys, examQuestions, exams, questionOptions, questions } from "@/lib/db/schema";

import type { Lang } from "./agent-core";
import { sameQuestion, toAscii } from "./same";
import { normalize } from "./search";

/*
 * A question somebody pastes into Disha may be in our own question bank, with its answer and explanation:
 * no AI is needed then. Never from an exam that hasn't been held, is running, or whose results are still
 * to come; `secret` says the question is in one, so nothing about it is answered from here or kept.
 */
export type BankAnswer = { id: string; text: string };

const ALIKE = 0.62;
const figures = (s: string) => (toAscii(s).match(/\d+(?:\.\d+)?/g) ?? []).join(" ");
/** Alike in the database only finds candidates (a database may not even know Bangla letters); here it must be the very question. */
const fits = (stem: string, message: string, lang: Lang) => figures(stem) === figures(message) && (normalize(stem) === normalize(message) || sameQuestion(stem, message, lang));

/** `now`: in an exam running this minute, `soon`: in one still to come or whose results are. */
type Secret = "now" | "soon" | null;
export async function fromBank(message: string, lang: Lang): Promise<{ answer: BankAnswer | null; secret: Secret }> {
  const none = { answer: null, secret: null };
  // With its options pasted along, only the question itself is compared.
  const text = message.split(/\n|(?:^|\s)[(（]?(?:ক|A|a)[)）.]\s/)[0]!.trim().slice(0, 400);
  if (normalize(text).length < 12) return none;
  const like = sql<number>`similarity(${questions.stem}, ${text})::float`;
  const rows = await db
    .select({ id: questions.id, stem: questions.stem, status: questions.status, type: questions.type, explanation: questions.explanation, like })
    .from(questions)
    .where(and(isNull(questions.parentId), sql`${questions.stem} % ${text}`, sql`${like} >= ${ALIKE}`))
    .orderBy(sql`${like} desc`)
    .limit(4);
  const same = rows.filter((r) => fits(r.stem, text, lang));
  if (!same.length) return none;
  const ids = same.map((r) => r.id);
  const now = new Date();
  const closed = await db
    .select({ startsAt: exams.startsAt, endsAt: exams.endsAt, status: exams.status })
    .from(examQuestions)
    .innerJoin(exams, eq(exams.id, examQuestions.examId))
    .where(and(inArray(examQuestions.questionId, ids), eq(exams.mode, "live"), or(inArray(exams.status, ["draft", "scheduled"]), gt(exams.endsAt, now), gt(exams.resultPublishAt, now))))
    .orderBy(asc(exams.startsAt))
    .limit(20);
  if (closed.length) return { answer: null, secret: closed.some((e) => e.status !== "draft" && !!e.startsAt && e.startsAt <= now && !!e.endsAt && e.endsAt > now) ? "now" : "soon" };
  const q = same.find((r) => r.status === "active" && r.explanation?.trim());
  if (!q) return none;
  const [options, [key]] = await Promise.all([
    db.select().from(questionOptions).where(eq(questionOptions.questionId, q.id)).orderBy(asc(questionOptions.sort)),
    db.select({ accepted: answerKeys.accepted }).from(answerKeys).where(eq(answerKeys.questionId, q.id)),
  ]);
  const right = q.type === "mcq_single" || q.type === "true_false" ? options.filter((o) => o.isCorrect).map((o) => o.text) : (key?.accepted.slice(0, 1) ?? []);
  if (!right.length && q.type !== "written") return none;
  const said = right.length ? `**${lang === "bn" ? "উত্তর" : "Answer"}: ${right.join(", ")}**\n\n` : "";
  return { answer: { id: q.id, text: `${said}${q.explanation!.trim()}` }, secret: null };
}
