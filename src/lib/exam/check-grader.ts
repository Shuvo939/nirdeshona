import "server-only";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";

import { AiBudgetError, completeJson, type AiRequest, type AiResponse } from "@/lib/ai";
import { repairNote } from "@/lib/ai/contract";
import { askOwnModel } from "@/lib/ai/own";
import type { OwnProvider } from "@/lib/ai/own-rules";
import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { examAttempts, exams, gradingResults, gradingVerdicts, rubrics, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { readyForChecks } from "@/lib/grading/checks";
import { agree, buildChecksPrompt, CHECKS_PROMPT_VERSION, CHECKS_SCHEMA, checksOutputTokens, parseGrader, readChecks, scoreJudged, verdictKey, type CheckInput, type Judged } from "@/lib/grading/grade-v2";
import { setting } from "@/lib/settings";

/*
 * Marking one written answer with `grade-v2` (lib/grading/grade-v2.ts): which grader an exam uses, the calls, the
 * retry, the second look at an unsure answer in live exams, and the memory of identical answers.
 * On only when the setting `grading.v2` is 1, GRADING_MODEL names a fixed model and the rubric has approved checks;
 * anything else is marked by `grade-v1` as before.
 */

/** A live exam's model is not answering: the paper waits for it rather than going to another model. */
export class GraderDownError extends Error {}

const V1 = "grade-v1";

/** The grader of this exam: fixed for a live exam by its first marked answer, so one exam never has two. */
async function graderOf(exam: { id: string; mode: string; grader: string | null }) {
  const now = parseGrader(env("GRADING_MODEL"));
  if (exam.mode !== "live") return now;
  if (exam.grader) return parseGrader(exam.grader);
  const [old] = await db
    .select({ id: gradingResults.id })
    .from(gradingResults)
    .where(and(eq(gradingResults.promptVersion, V1), sql`${gradingResults.answerId} in (select aa.id from attempt_answers aa join exam_attempts ea on ea.id = aa.attempt_id where ea.exam_id = ${exam.id})`))
    .limit(1);
  const pick = old || !now ? V1 : now.name;
  // Not configured yet: nothing is fixed until there is a choice.
  if (!old && !now) return null;
  const [set] = await db.update(exams).set({ grader: pick }).where(and(eq(exams.id, exam.id), isNull(exams.grader))).returning({ grader: exams.grader });
  const grader = set?.grader ?? (await db.select({ grader: exams.grader }).from(exams).where(eq(exams.id, exam.id)))[0]?.grader;
  return parseGrader(grader);
}

export type CheckedGrade =
  | {
      ok: true;
      score: number;
      criteria: { name: string; score: number; maxScore: number; reason?: string }[] | null;
      checks: Judged["checks"] | null;
      feedback: string;
      needsReview: boolean;
      /** The mark of an identical answer, no call made. */
      remembered: boolean;
      key: string;
      rubricId: string;
      provider: string;
      model: string;
      inputTokens?: number;
      outputTokens?: number;
      latencyMs: number;
    }
  /** Twice an unusable reply: no mark is made up, a teacher marks it. */
  | { ok: false; reason: string };

type Job = {
  attemptId: string;
  question: { id: string; language: string; stem: string };
  parentStem?: string | null;
  maxScore: number;
  answer: string;
  /** Who it is for and how urgent (lib/ai/lanes). */
  ask?: Pick<AiRequest, "who" | "lane">;
  /** The student's own AI judges (lib/exam/own-mark): an account of theirs and the model that may mark. */
  own?: { userId: string; provider: string; model: string };
  /** Only to compare (lib/exam/shadow): before the switch is on, practice only, nothing remembered or reused. */
  shadow?: boolean;
};

/** Mark with checks, or null when this answer isn't for `grade-v2`. */
export async function gradeByChecks(job: Job): Promise<CheckedGrade | null> {
  if (!job.shadow && (await setting("grading.v2")) <= 0) return null;
  const [at] = await db
    .select({ layout: examAttempts.layout, exam: { id: exams.id, mode: exams.mode, grader: exams.grader } })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.id, job.attemptId));
  if (!at) return null;
  // The rubric as it was when the attempt started; attempts from before that was kept use grade-v1.
  const rubricId = at.layout.rubrics?.[job.question.id];
  if (!rubricId) return null;
  const [rubric] = await db.select().from(rubrics).where(eq(rubrics.id, rubricId));
  if (!readyForChecks(rubric, job.maxScore)) return null;
  // A live exam is always marked by us.
  if ((job.own || job.shadow) && at.exam.mode === "live") return null;
  const grader = job.own ? { ...job.own, name: `own ${job.own.provider}/${job.own.model}` } : await graderOf(at.exam);
  if (!grader) return null;

  const live = at.exam.mode === "live";
  const input: CheckInput = {
    language: job.question.language,
    stem: job.question.stem,
    parentStem: job.parentStem,
    modelAnswer: rubric.modelAnswer,
    keyPoints: rubric.keyPoints,
    acceptedAlternatives: rubric.acceptedAlternatives,
    criteria: rubric.criteria,
    answer: job.answer,
  };
  const key = await verdictKey({ questionId: job.question.id, rubricVersion: rubric.version, maxScore: job.maxScore }, input);
  const known = job.shadow ? null : await recall(key, rubric.id);
  if (known) return known;

  const req: AiRequest = { ...buildChecksPrompt(input), maxOutputTokens: checksOutputTokens(rubric.criteria), schema: CHECKS_SCHEMA, temperature: 0, feature: job.shadow ? "grading-shadow" : "grading", model: grader.model, ...job.ask };
  const spent = { inputTokens: 0, outputTokens: 0, latencyMs: 0 };
  const ask = async (r: AiRequest): Promise<AiResponse> => {
    try {
      const res = job.own ? await askOwnModel(job.own.userId, job.own.provider as OwnProvider, job.own.model, r) : await completeJson(r, [grader.provider]);
      spent.inputTokens += res.inputTokens ?? 0;
      spent.outputTokens += res.outputTokens ?? 0;
      spent.latencyMs += res.latencyMs;
      return res;
    } catch (err) {
      if (live && !(err instanceof AiBudgetError)) throw new GraderDownError(err instanceof Error ? err.message : String(err));
      throw err;
    }
  };
  /** One reading: the reply, or after a rejected one a second try with the reasons. */
  const read = async (r: AiRequest) => {
    const first = await ask(r);
    const one = readChecks(first.text, input);
    if (one.ok) return one;
    const second = readChecks((await ask({ ...r, user: r.user + repairNote(first.text, one.problems) })).text, input);
    if (!second.ok) console.warn(`[ai check] ${CHECKS_PROMPT_VERSION} ${grader.name}: ${second.problems.map((p) => p.code).join(", ")}`);
    return second;
  };

  const got = await read(req);
  if (!got.ok) return { ok: false, reason: `checks: ${got.problems.map((p) => p.code).join(", ")}` };
  const judged = got.value;
  let needsReview = judged.instructionInAnswer;
  if (judged.checks.some((c) => c.unsure)) {
    // A live exam gets a second, independent look; a practice answer goes on the teacher's list with its mark.
    const again = live ? await read({ ...req, temperature: 0.5 }) : null;
    if (!again?.ok || !agree(judged, again.value)) needsReview = true;
  }
  const { score, criteria } = scoreJudged(rubric.criteria, judged);
  const grade = { ok: true as const, score, criteria, checks: judged.checks, feedback: judged.feedback, needsReview, remembered: false, key, rubricId: rubric.id, provider: grader.provider, model: grader.model, ...spent };
  // Their AI's verdict is theirs alone: never remembered for others. A comparison decides nothing.
  if (needsReview || job.own || job.shadow) return grade;
  // Two identical answers marked at the same moment: the first one kept decides for both.
  const kept = await db
    .insert(gradingVerdicts)
    .values({ key, questionId: job.question.id, score, criteria, checks: judged.checks, feedback: judged.feedback, provider: grader.provider, model: grader.model })
    .onConflictDoNothing()
    .returning({ key: gradingVerdicts.key });
  return kept.length ? grade : ((await recall(key, rubric.id)) ?? grade);
}

async function recall(key: string, rubricId: string): Promise<CheckedGrade | null> {
  const [v] = await db.select().from(gradingVerdicts).where(eq(gradingVerdicts.key, key));
  if (!v) return null;
  return { ok: true, score: v.score, criteria: v.criteria, checks: v.checks, feedback: v.feedback, needsReview: false, remembered: true, key, rubricId, provider: v.provider, model: v.model, latencyMs: 0 };
}

/**
 * A teacher changed the mark of this answer: identical answers from now on get the teacher's mark. The AI's reasons
 * and comment no longer fit, and the teacher's own comment was for one student, so neither is passed on.
 */
export async function correctVerdict(tx: Pick<typeof db, "select" | "update">, answerId: string, score: number): Promise<void> {
  const [last] = await tx
    .select({ key: gradingResults.verdictKey })
    .from(gradingResults)
    .where(and(eq(gradingResults.answerId, answerId), eq(gradingResults.payer, "platform")))
    .orderBy(sql`${gradingResults.createdAt} desc`)
    .limit(1);
  if (!last?.key) return;
  await tx.update(gradingVerdicts).set({ score, criteria: null, checks: null, feedback: "", correctedAt: new Date() }).where(and(eq(gradingVerdicts.key, last.key), sql`${gradingVerdicts.score} <> ${score}`));
}

const HOUR = 3_600_000;
/** A live exam's answer waits this long for its model before a teacher gets it. */
export const WAIT_MAX = 6 * HOUR;
export const WAIT_ALERT = HOUR;

/** Tell the exam's maker and the owners, once per exam, that its marking is held up. */
export async function alertGraderDown(attemptId: string): Promise<void> {
  const [exam] = await db.select({ id: exams.id, title: exams.title, by: exams.createdBy }).from(exams).innerJoin(examAttempts, eq(examAttempts.examId, exams.id)).where(eq(examAttempts.id, attemptId));
  if (!exam) return;
  const [first] = await db.update(exams).set({ graderAlertAt: new Date() }).where(and(eq(exams.id, exam.id), isNull(exams.graderAlertAt))).returning({ id: exams.id });
  if (!first) return;
  const owners = await db.select({ id: users.id }).from(users).where(inArray(users.role, ["super_admin"]));
  for (const id of new Set([...(exam.by ? [exam.by] : []), ...owners.map((o) => o.id)])) {
    await notify(id, {
      kind: "system",
      title: "লিখিত উত্তরের মূল্যায়ন আটকে আছে",
      body: `“${exam.title}”: AI মডেল সাড়া দিচ্ছে না। উত্তরগুলো অপেক্ষায় আছে, ৬ ঘণ্টা পর শিক্ষকের তালিকায় যাবে।`,
      email: { title: "Marking of a live exam is held up", body: `“${exam.title}”: the AI model has not answered for over an hour. The answers are waiting; after 6 hours they go to the teachers' list.` },
      href: "/dashboard/work",
    });
  }
}
