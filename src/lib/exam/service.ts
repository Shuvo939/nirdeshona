import "server-only";

import { and, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import {
  answerKeys,
  attemptAnswers,
  examAttempts,
  exams,
  gradingJobs,
  gradingResults,
  questionOptions,
  questions,
  rubrics,
  type AnswerResponse,
} from "@/lib/db/schema";
import { bindings } from "@/lib/env";
import { buildPrompt, parseOutcome, PROMPT_VERSION } from "@/lib/grading/ai-grader";
import { isStimulus } from "@/lib/grading/criteria";
import { CHECKS_PROMPT_VERSION } from "@/lib/grading/grade-v2";
import { runArchive } from "./archive";
import { shadowMark } from "./shadow";
import { alertGraderDown, gradeByChecks, GraderDownError, WAIT_ALERT, WAIT_MAX } from "./check-grader";
import { gradeAttempt } from "./grade-attempt";
import { isFail, liveEnabled, liveStore, withLive } from "./live";
import { ownerColumns, ownerOf, ownerWhere, isGuest, type Owner } from "./owner";
import { dailyAllowance, drawBySections } from "./draw";
import { getPaper } from "./paper";
import { queueJobs, runOwnJob } from "./own-mark";
import { payForMarking, returnAnswerShare } from "./payer";
import { inSlot } from "./slot-rules";
import { myBooking } from "./slots";
import { myEntry } from "./competition";
import { purgeUsedTokens } from "@/lib/captcha";
import { flushViews, purgeViewHits } from "@/lib/views";
import { refreshExamSchedule } from "@/lib/autopilot/schedule";
import { examStarted, examSubmitted } from "@/lib/counters/exam-board";
import { pushResults } from "./stats";

/*
 * Examination engine: start → autosave → submit → grade.
 * The server clock decides time; the browser timer is only a display.
 * Objective answers are graded on submit; written answers become grading jobs that
 * Cloudflare Queues delivers to /api/internal/grade (or run in-process when no queue exists).
 */

export class ExamError extends Error {
  constructor(
    readonly code: "not_found" | "not_open" | "max_attempts" | "daily_limit" | "not_yours" | "closed" | "invalid" | "login_required" | "no_slot" | "slot_wait" | "slot_missed" | "not_registered",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export const GRACE_MS = 30_000; // network slack after the deadline (cf-worker-entry.mjs uses the same value)
const MAX_TRIES = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isExamOpen(exam: typeof exams.$inferSelect, now = new Date()): boolean {
  if (exam.status !== "open" && exam.status !== "scheduled") return false;
  if (exam.mode === "practice") return exam.status === "open";
  return !!exam.startsAt && !!exam.endsAt && now >= exam.startsAt && now < exam.endsAt;
}

/** Exams that may be taken without signing in: practice exams the admin opened to guests. */
export function guestAllowed(exam: Pick<typeof exams.$inferSelect, "guestAccess" | "mode" | "custom">): boolean {
  return exam.guestAccess && exam.mode === "practice" && !exam.custom;
}

/* ------------------------------------------------------------------ start */

/**
 * Start (or resume) an attempt. The question paper comes from a short in-memory cache (paper.ts),
 * so a burst of students starting the same live exam costs Postgres about one query each plus the
 * insert. On Workers the answers live in the attempt's Durable Object until submission, so no answer
 * rows are written here; elsewhere they are created up front as before.
 */
export async function startAttempt(examId: string, userId: Owner) {
  const paper = await getPaper(examId);
  if (!paper) throw new ExamError("not_found");
  const { exam } = paper;
  if (!isExamOpen(exam)) throw new ExamError("not_open");
  // Guests only where the exam allows it (practice exams; live exams rank signed-in students).
  if (isGuest(userId) && !guestAllowed(exam)) throw new ExamError("login_required");
  // Competitions: only students who registered (name for the certificate, phone, institution).
  if (exam.mode === "live" && exam.competition && !isGuest(userId) && !(await myEntry(examId, userId))) throw new ExamError("not_registered");
  // Slotted live exams: only inside the slot the student booked.
  if (exam.mode === "live" && exam.slotted && !isGuest(userId)) {
    const slot = await myBooking(examId, userId);
    if (!slot) throw new ExamError("no_slot");
    const when = inSlot(slot);
    if (when !== "now") {
      // Someone already inside may still resume below; a new start is refused.
      const [running] = await db.select({ id: examAttempts.id }).from(examAttempts).where(and(eq(examAttempts.examId, examId), ownerWhere(userId), eq(examAttempts.status, "in_progress"))).limit(1);
      if (!running) throw new ExamError(when === "wait" ? "slot_wait" : "slot_missed");
    }
  }

  // Earlier attempts: resume an unfinished one instead of starting another, and count them.
  const mine = await db.select().from(examAttempts).where(and(eq(examAttempts.examId, examId), ownerWhere(userId)));
  const open = mine.find((a) => a.status === "in_progress");
  if (open) {
    if (open.expiresAt.getTime() + GRACE_MS > Date.now()) return open;
    await finalizeAttempts([open.id]);
  }
  if (exam.maxAttempts && mine.length >= exam.maxAttempts) throw new ExamError("max_attempts");
  if (!dailyAllowance(mine.map((a) => a.startedAt), exam.attemptsPerDay).allowed) throw new ExamError("daily_limit");
  if (paper.top.length === 0) throw new ExamError("invalid", "exam has no questions");

  // Stimulus questions (creative/comprehension) are replaced by their parts, kept in order.
  // Random mode draws a fresh set from the paper for every attempt.
  // Pattern-made random exams draw each section's share.
  const blocks = drawBySections(paper.top, exam.mode === "practice" ? exam.drawPlan : null, exam.drawCount, exam.shuffleQuestions, Math.random, (q) => paper.sketches.get(q.id)).map((q) => {
    const parts = paper.children.filter((c) => c.parentId === q.id);
    return parts.length > 0 ? parts.map((p) => ({ id: p.id, marks: p.marks })) : isStimulus(q.type) ? [] : [{ id: q.id, marks: q.override ?? q.marks }]; // a passage without parts asks nothing
  });
  const answerable = blocks.flat();
  if (!answerable.length) throw new ExamError("invalid", "exam has no questions");

  const options: Record<string, string[]> = {};
  for (const a of answerable) {
    const ids = (paper.options.get(a.id) ?? []).map((o) => o.id);
    if (ids.length) options[a.id] = exam.shuffleOptions ? shuffle(ids) : ids;
  }
  const marks = Object.fromEntries(answerable.map((a) => [a.id, a.marks]));
  const rubricIds = Object.fromEntries(answerable.flatMap((a) => (paper.rubrics.has(a.id) ? [[a.id, paper.rubrics.get(a.id)!]] : [])));

  const now = Date.now();
  let expires = now + exam.durationMinutes * 60_000;
  if (exam.mode === "live" && exam.endsAt) expires = Math.min(expires, exam.endsAt.getTime());
  const maxScore = answerable.reduce((s, a) => s + Number(a.marks), 0);
  const values = {
    examId,
    ...ownerColumns(userId),
    attemptNo: Math.max(0, ...mine.map((a) => a.attemptNo)) + 1,
    startedAt: new Date(now),
    expiresAt: new Date(expires),
    layout: { questions: answerable.map((a) => a.id), options, marks, locked: exam.lockAnswers ? answerable.filter((a) => LOCKABLE.has(paper.questions.get(a.id)?.type ?? "")).map((a) => a.id) : undefined, negative: exam.negativePerWrong, ...(Object.keys(rubricIds).length ? { rubrics: rubricIds } : {}) },
    maxScore,
  };

  const store = liveEnabled();
  const attempt = store
    ? (await db.insert(examAttempts).values(values).returning())[0]
    : await db.transaction(async (tx) => {
        const [row] = await tx.insert(examAttempts).values(values).returning();
        await tx.insert(attemptAnswers).values(answerable.map((a) => ({ attemptId: row.id, questionId: a.id, maxScore: Number(a.marks) })));
        return row;
      });
  // The live counter is one object per exam that every student's start reaches: count it after the
  // response so nobody waits for it (load test: it added about a second to "start").
  if (!exam.custom) after(() => examStarted(examId).then(() => undefined));
  if (store) {
    // If this fails, the first autosave creates the object from Postgres (live.ts → hydrate).
    await liveStore(attempt.id)
      ?.init({ attemptId: attempt.id, userId, startedAt: now, expiresAt: expires, questions: values.layout.questions, locked: values.layout.locked })
      .catch((err) => console.warn(`[exam] init ${attempt.id}: ${err}`));
  }
  return attempt;
}

/** Answers that can lock: one click is the whole answer (typed and multi-pick answers build up). */
export const LOCKABLE = new Set(["mcq_single", "true_false"]);

/* ------------------------------------------------------------------ autosave */

type ProgressItem = { questionId: string; response?: AnswerResponse | null; timeSpentMs?: number; flagged?: boolean };

/**
 * The runner's batched autosave: answers, cumulative time per question and "review later" flags.
 * On Workers it goes to the attempt's Durable Object (no database work at all); elsewhere the
 * attempt is checked once and the rows are updated in one pipelined round trip.
 */
export async function saveProgressBatch(attemptId: string, userId: string, items: ProgressItem[]) {
  const live = await withLive(attemptId, (s) => s.save(userId, items));
  if (live) {
    if (isFail(live)) throw new ExamError(live.error === "uninitialized" ? "closed" : live.error);
    return;
  }
  const [attempt] = await db
    .select({ userId: examAttempts.userId, guestId: examAttempts.guestId, status: examAttempts.status, expiresAt: examAttempts.expiresAt, startedAt: examAttempts.startedAt, layout: examAttempts.layout })
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId));
  if (!attempt) throw new ExamError("not_found");
  if (ownerOf(attempt) !== userId) throw new ExamError("not_yours");
  if (attempt.status !== "in_progress" || attempt.expiresAt.getTime() + GRACE_MS < Date.now()) throw new ExamError("closed");
  if (items.some((p) => !attempt.layout.questions.includes(p.questionId))) throw new ExamError("invalid", "question is not part of this attempt");
  const locked = new Set(attempt.layout.locked ?? []);
  const cap = attempt.expiresAt.getTime() - attempt.startedAt.getTime();
  const now = new Date();
  const updates = items.flatMap((p) => {
    const values: Record<string, unknown> = {};
    // Locked exams (BCS): set the answer only while it is still empty.
    const lock = locked.has(p.questionId);
    if (p.response !== undefined && !(lock && p.response === null)) Object.assign(values, lock ? { response: sql`coalesce(${attemptAnswers.response}, ${JSON.stringify(p.response)}::jsonb)`, savedAt: now } : { response: p.response, savedAt: now });
    if (typeof p.flagged === "boolean") values.flagged = p.flagged;
    if (typeof p.timeSpentMs === "number" && p.timeSpentMs > 0) {
      values.timeSpentMs = sql`greatest(${attemptAnswers.timeSpentMs}, ${Math.min(Math.round(p.timeSpentMs), cap)})`;
    }
    if (Object.keys(values).length === 0) return [];
    return [
      db
        .update(attemptAnswers)
        .set(values)
        .where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.questionId, p.questionId)))
        .returning({ id: attemptAnswers.id }),
    ];
  });
  const results = await Promise.all(updates);
  if (results.some((r) => r.length === 0)) throw new ExamError("invalid", "question is not part of this attempt");
}

/** Suspicious-activity log for live exams (tab switches, paste). Best effort. */
export async function logAttemptEvent(attemptId: string, userId: string, type: string) {
  const live = await withLive(attemptId, (s) => s.event(userId, type));
  if (live) return;
  await db
    .update(examAttempts)
    .set({ events: sql`${examAttempts.events} || ${JSON.stringify([{ at: new Date().toISOString(), type: type.slice(0, 40) }])}::jsonb` })
    .where(and(eq(examAttempts.id, attemptId), ownerWhere(userId), eq(examAttempts.status, "in_progress")));
}

/* ------------------------------------------------------------------ submit + grade */

/**
 * The student submits. On Workers the attempt's Durable Object closes (no more saves) and puts the
 * attempt on the submit queue, which writes it to Postgres within seconds — a whole exam ending at
 * once becomes a steady stream of batched writes. The page shows "preparing your result" meanwhile.
 * Elsewhere the attempt is written and graded right away.
 */
export async function submitAttempt(attemptId: string, userId: string): Promise<{ status: string }> {
  const live = await withLive(attemptId, (s) => s.submit(userId));
  if (live && !isFail(live)) return { status: "submitted" };
  if (live && live.error === "not_yours") throw new ExamError("not_yours");

  const [row] = await db.select({ userId: examAttempts.userId, guestId: examAttempts.guestId, status: examAttempts.status }).from(examAttempts).where(eq(examAttempts.id, attemptId));
  if (!row) throw new ExamError("not_found");
  if (ownerOf(row) !== userId) throw new ExamError("not_yours");
  if (row.status !== "in_progress") return { status: row.status };
  await finalizeAttempts([attemptId]);
  const [after] = await db.select({ status: examAttempts.status }).from(examAttempts).where(eq(examAttempts.id, attemptId));
  return { status: after?.status ?? "submitted" };
}

type GradingData = {
  questions: Map<string, { type: string; evaluation: string; negativeMarks: number; marks: number }>;
  options: Map<string, { id: string; isCorrect: boolean; matchKey: string | null }[]>;
  keys: Map<string, typeof answerKeys.$inferSelect>;
};

/** Questions, options and keys needed to grade, loaded once per exam per batch. */
async function gradingData(questionIds: string[]): Promise<GradingData> {
  if (questionIds.length === 0) return { questions: new Map(), options: new Map(), keys: new Map() };
  const [qs, opts, keys] = await Promise.all([
    db
      .select({ id: questions.id, type: questions.type, evaluation: questions.evaluation, negativeMarks: questions.negativeMarks, marks: questions.marks })
      .from(questions)
      .where(inArray(questions.id, questionIds)),
    db
      .select({ id: questionOptions.id, questionId: questionOptions.questionId, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, questionIds)),
    db.select().from(answerKeys).where(inArray(answerKeys.questionId, questionIds)),
  ]);
  const options = new Map<string, { id: string; isCorrect: boolean; matchKey: string | null }[]>();
  for (const o of opts) options.set(o.questionId, [...(options.get(o.questionId) ?? []), { id: o.id, isCorrect: o.isCorrect, matchKey: o.matchKey }]);
  return {
    questions: new Map(qs.map((q) => [q.id, { type: q.type, evaluation: q.evaluation, negativeMarks: Number(q.negativeMarks), marks: Number(q.marks) }])),
    options,
    keys: new Map(keys.map((k) => [k.questionId, k])),
  };
}

/**
 * The student calls off an exam started by mistake or unprepared: the running attempt is taken away, so it gives no result
 * and doesn't count against the exam's number of tries. Never a live exam, and never one that was handed in.
 */
export async function cancelAttempt(attemptId: string, userId: string): Promise<void> {
  const [row] = await db
    .select({ userId: examAttempts.userId, guestId: examAttempts.guestId, status: examAttempts.status, mode: exams.mode })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.id, attemptId));
  // Somebody else's looks like none at all.
  if (!row || ownerOf(row) !== userId) throw new ExamError("not_found");
  if (row.mode === "live" || row.status !== "in_progress") throw new ExamError("closed");
  // Handed in a moment ago, and on its way to the database.
  const live = await withLive(attemptId, (s) => s.snapshot(userId));
  if (live && (isFail(live) || live.status !== "open")) throw new ExamError("closed");
  const gone = await db.delete(examAttempts).where(and(eq(examAttempts.id, attemptId), ownerWhere(userId), eq(examAttempts.status, "in_progress"))).returning({ id: examAttempts.id });
  if (!gone.length) throw new ExamError("closed");
  await liveStore(attemptId)?.done().catch(() => {});
}

/**
 * Write submitted attempts to Postgres and grade them: used by the submit queue (a batch at a time),
 * the cron (expired attempts) and the non-Workers submit. Each attempt costs one read, one
 * transaction of three statements and, for written answers, one queue message — never one statement
 * per answer. Safe to repeat: an attempt that is no longer in progress is skipped.
 */
export async function finalizeAttempts(attemptIds: string[]): Promise<{ done: string[]; failed: string[] }> {
  const ids = [...new Set(attemptIds)];
  if (ids.length === 0) return { done: [], failed: [] };
  const attempts = await db.select().from(examAttempts).where(inArray(examAttempts.id, ids));
  const byExam = new Map<string, Promise<GradingData>>();
  const aiReady = configuredProviders().length > 0;
  const done: string[] = [];
  const failed: string[] = [];
  const closed: { id: string; examId: string }[] = [];

  const one = async (attempt: typeof examAttempts.$inferSelect) => {
    const store = liveStore(attempt.id);
    if (attempt.status !== "in_progress") {
      await store?.done().catch(() => {});
      return;
    }
    const drained = store ? await store.drain() : null;
    const saved = drained
      ? null
      : await db
          .select({ questionId: attemptAnswers.questionId, response: attemptAnswers.response, timeSpentMs: attemptAnswers.timeSpentMs, flagged: attemptAnswers.flagged, maxScore: attemptAnswers.maxScore })
          .from(attemptAnswers)
          .where(eq(attemptAnswers.attemptId, attempt.id));
    const answers = new Map((drained?.answers ?? saved ?? []).map((a) => [a.questionId, a]));
    const savedMax = new Map((saved ?? []).map((a) => [a.questionId, Number(a.maxScore)]));

    const examKey = attempt.examId;
    if (!byExam.has(examKey)) byExam.set(examKey, gradingData(attempt.layout.questions));
    let data = await byExam.get(examKey)!;
    // Shuffled subsets (custom quizzes) can differ per attempt: load what's missing.
    if (attempt.layout.questions.some((q) => !data.questions.has(q))) data = await gradingData(attempt.layout.questions);

    const items = attempt.layout.questions
      .filter((qid) => data.questions.has(qid))
      .map((qid) => {
        const q = data.questions.get(qid)!;
        const key = data.keys.get(qid);
        return {
          questionId: qid,
          response: answers.get(qid)?.response ?? null,
          maxScore: attempt.layout.marks?.[qid] ?? savedMax.get(qid) ?? q.marks,
          // The exam's own wrong-answer penalty (BCS) replaces each question's.
          question: attempt.layout.negative != null ? { ...q, negativeMarks: Number(attempt.layout.negative) } : q,
          options: data.options.get(qid) ?? [],
          key: key
            ? {
                accepted: key.accepted ?? [],
                patterns: key.patterns ?? [],
                numericValue: key.numericValue == null ? null : Number(key.numericValue),
                tolerance: Number(key.tolerance ?? 0),
                caseSensitive: key.caseSensitive,
                ignorePunctuation: key.ignorePunctuation,
                gapMarks: key.gapMarks,
                partialCredit: key.partialCredit,
              }
            : null,
        };
      });
    // Guest attempts: answers the rules can't mark wait ("pending", no AI call, no teacher queue)
    // until the student signs in and saves the attempt (claimGuestAttempt).
    const guest = !attempt.userId;
    const graded = gradeAttempt(items, aiReady || guest);
    // Who pays for the AI's part is settled before the result is written; when nobody can yet, those answers wait.
    let paid: Awaited<ReturnType<typeof payForMarking>> = null;
    if (attempt.userId && graded.pending.length) {
      const exam = (await getPaper(attempt.examId))?.exam;
      if (!exam) throw new Error("exam not found");
      paid = await payForMarking({ attemptId: attempt.id, userId: attempt.userId, exam, answers: graded.pending.length });
      if (!paid) for (const r of graded.rows) if (r.status === "pending") r.status = "waiting";
    }
    const records = graded.rows.map((r, i) => {
      const a = answers.get(r.questionId);
      return {
        question_id: r.questionId,
        response: a?.response ?? null,
        time_spent_ms: a?.timeSpentMs ?? 0,
        flagged: a?.flagged ?? false,
        max_score: items[i].maxScore,
        score: r.score,
        status: r.status,
        graded_by: r.gradedBy,
      };
    });
    const closedAt = Math.min(Date.now(), attempt.expiresAt.getTime());
    const events = drained?.events ?? [];

    const pendingIds = await db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(examAttempts)
        .set({
          status: graded.unmarked ? "grading" : "graded",
          submittedAt: new Date(closedAt),
          gradedAt: graded.unmarked ? null : new Date(),
          objectiveScore: graded.objective,
          subjectiveScore: 0,
          totalScore: graded.total,
          ...(paid ? { gradingPayer: paid.payer, gradingCredits: paid.credits } : {}),
          ...(events.length ? { events: sql`${examAttempts.events} || ${JSON.stringify(events)}::jsonb` } : {}),
        })
        .where(and(eq(examAttempts.id, attempt.id), eq(examAttempts.status, "in_progress")))
        .returning({ id: examAttempts.id });
      if (!claimed) return null; // someone else finished it
      const written = records.length
        ? await tx.execute<{ id: string; question_id: string; status: string }>(sql`
            insert into attempt_answers (attempt_id, question_id, response, saved_at, time_spent_ms, flagged, max_score, score, status, graded_by)
            select ${attempt.id}::uuid, x.question_id, x.response, now(), x.time_spent_ms, x.flagged, x.max_score, x.score, x.status::answer_status, x.graded_by::graded_by
            from jsonb_to_recordset(${JSON.stringify(records)}::jsonb)
              as x(question_id uuid, response jsonb, time_spent_ms int, flagged boolean, max_score numeric, score numeric, status text, graded_by text)
            on conflict (attempt_id, question_id) do update set
              response = excluded.response, time_spent_ms = greatest(attempt_answers.time_spent_ms, excluded.time_spent_ms),
              flagged = excluded.flagged, score = excluded.score, status = excluded.status, graded_by = excluded.graded_by
            returning id, question_id, status`)
        : [];
      const pending = [...written].filter((w) => w.status === "pending").map((w) => w.id);
      if (guest) return [];
      if (pending.length) await tx.insert(gradingJobs).values(pending.map((answerId) => ({ answerId }))).onConflictDoNothing();
      return pending;
    });
    if (pendingIds) await enqueueGrading(pendingIds);
    if (pendingIds !== null) closed.push({ id: attempt.id, examId: attempt.examId });
    await store?.done().catch(() => {});
  };

  // Several at a time (each is a Durable Object read plus one short transaction): enough to drain
  // a 20,000-student exam in minutes, still steady pressure on the database instead of a spike.
  const queue = [...attempts];
  const missing = ids.filter((id) => !attempts.some((a) => a.id === id));
  done.push(...missing);
  await Promise.all(
    Array.from({ length: Math.min(10, queue.length) }, async () => {
      for (let a = queue.shift(); a; a = queue.shift()) {
        try {
          await one(a);
          done.push(a.id);
        } catch (err) {
          console.error(`[exam] finalize ${a.id}:`, err);
          failed.push(a.id);
        }
      }
    }),
  );
  // Live counters and the leaderboard objects (best-effort; Postgres already has everything).
  const perExam = new Map<string, number>();
  for (const c of closed) perExam.set(c.examId, (perExam.get(c.examId) ?? 0) + 1);
  await Promise.all([...perExam].map(([examId, n]) => examSubmitted(examId, n)));
  await pushResults(closed.map((c) => c.id)).catch((err) => console.warn("[exam] board", err));
  return { done, failed };
}

/* ------------------------------------------------------------------ guests */

/**
 * A signed-in student keeps a result they got as a guest: the attempt moves to their account
 * (counted against the exam's attempt limit) and answers waiting for AI grading are queued now.
 */
export async function claimGuestAttempt(attemptId: string, guest: Owner, userId: string): Promise<{ ok: true } | { error: "not_found" | "max_attempts" }> {
  const [a] = await db
    .select({ id: examAttempts.id, examId: examAttempts.examId, status: examAttempts.status, maxAttempts: exams.maxAttempts })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.id, attemptId), ownerWhere(guest), isNull(examAttempts.userId)));
  if (!a) return { error: "not_found" };
  const mine = await db.select({ n: examAttempts.attemptNo }).from(examAttempts).where(and(eq(examAttempts.examId, a.examId), eq(examAttempts.userId, userId)));
  if (a.maxAttempts && mine.length >= a.maxAttempts) return { error: "max_attempts" };
  const pending = await db.transaction(async (tx) => {
    const [moved] = await tx
      .update(examAttempts)
      .set({ userId, guestId: null, attemptNo: Math.max(0, ...mine.map((m) => m.n)) + 1 })
      .where(and(eq(examAttempts.id, attemptId), isNull(examAttempts.userId)))
      .returning({ id: examAttempts.id });
    if (!moved) return null;
    const rows = await tx.update(attemptAnswers).set({ status: "waiting" }).where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.status, "pending"))).returning({ id: attemptAnswers.id });
    return rows.map((r) => r.id);
  });
  if (pending === null) return { error: "not_found" };
  if (pending.length) await markWaiting(attemptId, userId);
  return { ok: true };
}

/**
 * Mark the written answers that wait for a payer: on "mark now", and when a guest's result is saved.
 * Pressed twice, it pays and queues once.
 */
export async function markWaiting(attemptId: string, userId: string): Promise<{ ok: true; queued: number } | { error: "not_found" | "credits" }> {
  const [a] = await db
    .select({ id: examAttempts.id, exam: exams })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.userId, userId), eq(examAttempts.status, "grading")));
  if (!a) return { error: "not_found" };
  const rows = await db.select({ id: attemptAnswers.id }).from(attemptAnswers).where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.status, "waiting")));
  if (!rows.length) return { ok: true, queued: 0 };
  const paid = await payForMarking({ attemptId, userId, exam: a.exam, answers: rows.length });
  if (!paid) return { error: "credits" };
  const queued = await db.transaction(async (tx) => {
    await tx.update(examAttempts).set({ gradingPayer: paid.payer, gradingCredits: paid.credits }).where(eq(examAttempts.id, attemptId));
    const now = await tx.update(attemptAnswers).set({ status: "pending" }).where(and(eq(attemptAnswers.attemptId, attemptId), eq(attemptAnswers.status, "waiting"))).returning({ id: attemptAnswers.id });
    if (now.length) await queueJobs(tx, now.map((r) => r.id), "platform");
    return now.map((r) => r.id);
  });
  await enqueueGrading(queued);
  return { ok: true, queued: queued.length };
}

/** Guest attempts nobody saved are removed after a week (their answers go with them). */
export async function purgeGuestAttempts(days: number) {
  const gone = await db
    .delete(examAttempts)
    .where(and(isNull(examAttempts.userId), lt(examAttempts.startedAt, new Date(Date.now() - days * 86_400_000))))
    .returning({ id: examAttempts.id });
  return gone.length;
}

export async function enqueueGrading(answerIds: string[]) {
  if (answerIds.length === 0) return;
  const queue = bindings().GRADING_QUEUE;
  if (queue) {
    for (let i = 0; i < answerIds.length; i += 100) {
      await queue.sendBatch(answerIds.slice(i, i + 100).map((answerId) => ({ body: { answerId } })));
    }
    return;
  }
  // No queue (local development): grade after the response is sent.
  after(async () => {
    for (const id of answerIds) await processGradingJob(id).catch((e) => console.warn(`[grading] ${id}: ${e}`));
  });
}

/** Totals and status from the current answer rows. */
export async function recomputeAttempt(attemptId: string) {
  const [before] = await db.select({ status: examAttempts.status, userId: examAttempts.userId, examId: examAttempts.examId }).from(examAttempts).where(eq(examAttempts.id, attemptId));
  const [agg] = await db
    .select({
      objective: sql<number>`coalesce(sum(${attemptAnswers.score}) filter (where ${attemptAnswers.gradedBy} = 'rule'), 0)::float`,
      subjective: sql<number>`coalesce(sum(${attemptAnswers.score}) filter (where ${attemptAnswers.gradedBy} in ('ai','teacher')), 0)::float`,
      total: sql<number>`coalesce(sum(${attemptAnswers.score}), 0)::float`,
      // Waiting for the AI, for a payer, or for a teacher because the AI couldn't: no mark yet. (An AI mark a teacher should check has one.)
      pending: sql<number>`count(*) filter (where ${attemptAnswers.status} in ('pending', 'waiting') or (${attemptAnswers.status} = 'needs_review' and ${attemptAnswers.score} is null))::int`,
    })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attemptId));
  await db
    .update(examAttempts)
    .set({
      objectiveScore: agg.objective,
      subjectiveScore: agg.subjective,
      totalScore: Math.max(0, agg.total),
      status: agg.pending > 0 ? "grading" : "graded",
      gradedAt: agg.pending > 0 ? null : new Date(),
    })
    .where(and(eq(examAttempts.id, attemptId), inArray(examAttempts.status, ["submitted", "grading", "graded"])));
  if (agg.pending === 0) await pushResults([attemptId]).catch((err) => console.warn("[exam] board", err));

  // Written answers finished grading in the background: tell the student.
  if (before?.status === "grading" && agg.pending === 0 && before.userId) {
    const [exam] = await db.select({ title: exams.title, locale: exams.locale, publishAt: exams.resultPublishAt }).from(exams).where(eq(exams.id, before.examId));
    const en = exam?.locale === "en";
    // Live exams with a later publish time stay quiet until results are public.
    if (exam?.publishAt && exam.publishAt.getTime() > Date.now()) return;
    await notify(before.userId, {
      kind: "result_ready",
      title: en ? "Your answers have been graded" : "আপনার উত্তরের মূল্যায়ন সম্পন্ন হয়েছে",
      body: exam?.title ?? null,
      email: { title: "Your exam result is ready", body: `${exam?.title ? `“${exam.title}” has been graded.` : "Your answers have been graded."} Open your result to see your marks and the feedback on each answer.` },
      href: `/exams/attempt/${attemptId}`,
    });
  }
}

/** One AI grading job. Safe to call twice: the job row is locked first. */
export async function processGradingJob(answerId: string): Promise<"done" | "skipped" | "waiting"> {
  const staleBefore = new Date(Date.now() - 5 * 60_000);
  const [job] = await db
    .update(gradingJobs)
    .set({ status: "processing", lockedAt: new Date(), tries: sql`${gradingJobs.tries} + 1`, updatedAt: new Date() })
    .where(
      and(
        eq(gradingJobs.answerId, answerId),
        or(eq(gradingJobs.status, "queued"), and(eq(gradingJobs.status, "processing"), lt(gradingJobs.lockedAt, staleBefore))),
      ),
    )
    .returning();
  if (!job) return "skipped";
  if (job.payer === "user") {
    const r = await runOwnJob(job, job.tries >= MAX_TRIES);
    if (r === "again") throw new Error("the student's own AI is busy");
    if (r) await recomputeAttempt(r.attemptId);
    return "done";
  }

  try {
    const [row] = await db
      .select({ answer: attemptAnswers, question: questions, userId: examAttempts.userId, credits: examAttempts.gradingCredits })
      .from(attemptAnswers)
      .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
      .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
      .where(eq(attemptAnswers.id, answerId));
    if (!row) throw new Error("answer not found");
    const { answer, question } = row;
    // Practice (paid in credits) waits behind live marking and the tools people have open.
    const ask = { who: row.userId ? { userId: row.userId } : ({ guest: true } as const), lane: row.credits ? ("practice" as const) : ("live" as const) };

    const parent = question.parentId ? (await db.select({ stem: questions.stem }).from(questions).where(eq(questions.id, question.parentId)))[0] : undefined;
    const text = answer.response && "text" in answer.response ? answer.response.text : JSON.stringify(answer.response ?? "");

    // By checks (grade-v2) when it is switched on and this question is ready for it; otherwise as below.
    const checked = await gradeByChecks({ attemptId: answer.attemptId, question, parentStem: parent?.stem, maxScore: answer.maxScore, answer: text, ask });
    if (checked) {
      await db.transaction(async (tx) => {
        if (checked.ok) {
          await tx.insert(gradingResults).values({
            answerId,
            provider: checked.provider,
            model: checked.model,
            promptVersion: CHECKS_PROMPT_VERSION,
            rubricId: checked.rubricId,
            score: checked.score,
            maxScore: answer.maxScore,
            criteria: checked.criteria,
            checks: checked.checks,
            verdictKey: checked.key,
            remembered: checked.remembered,
            feedback: checked.feedback,
            // Not the model's own word: unsure or doubtful verdicts are low, everything else is sure.
            confidence: checked.needsReview ? 0.5 : 1,
            inputTokens: checked.inputTokens,
            outputTokens: checked.outputTokens,
            latencyMs: checked.latencyMs,
          });
        }
        await tx
          .update(attemptAnswers)
          .set(checked.ok ? { score: checked.score, feedback: checked.feedback || null, gradedBy: "ai", status: checked.needsReview ? "needs_review" : "graded" } : { score: null, status: "needs_review" })
          .where(eq(attemptAnswers.id, answerId));
        await tx.update(gradingJobs).set({ status: checked.ok ? "done" : "failed", lastError: checked.ok ? null : checked.reason, lockedAt: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
      });
      if (!checked.ok) await returnAnswerShare(answerId).catch((e) => console.warn("[grading] credits", e));
      await recomputeAttempt(answer.attemptId);
      return "done";
    }

    const [rubric] = await db.select().from(rubrics).where(eq(rubrics.questionId, question.id)).orderBy(desc(rubrics.version)).limit(1);

    const input = {
      questionType: question.type,
      language: question.language,
      stem: question.stem,
      parentStem: parent?.stem,
      marks: answer.maxScore,
      rubric: rubric
        ? { modelAnswer: rubric.modelAnswer, keyPoints: rubric.keyPoints, criteria: rubric.criteria, acceptedAlternatives: rubric.acceptedAlternatives, deductions: rubric.deductions }
        : null,
      answer: text,
    };
    const ai = await completeJson({ ...buildPrompt(input), maxOutputTokens: 800, feature: "grading", ...ask });
    const outcome = parseOutcome(ai.text, input);

    await db.transaction(async (tx) => {
      await tx.insert(gradingResults).values({
        answerId,
        provider: ai.provider,
        model: ai.model,
        promptVersion: PROMPT_VERSION,
        rubricId: rubric?.id,
        score: outcome.score,
        maxScore: answer.maxScore,
        criteria: outcome.criteria,
        feedback: outcome.feedback,
        confidence: outcome.confidence,
        inputTokens: ai.inputTokens,
        outputTokens: ai.outputTokens,
        latencyMs: ai.latencyMs,
      });
      await tx
        .update(attemptAnswers)
        .set({ score: outcome.score, feedback: outcome.feedback, gradedBy: "ai", status: outcome.needsReview ? "needs_review" : "graded" })
        .where(eq(attemptAnswers.id, answerId));
      await tx.update(gradingJobs).set({ status: "done", lastError: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
    });
    await recomputeAttempt(answer.attemptId);
    // The student has the mark; the comparison is only for us.
    await shadowMark({ answerId, attemptId: answer.attemptId, question, parentStem: parent?.stem, maxScore: answer.maxScore, answer: text, score: outcome.score });
    return "done";
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // A live exam never changes model halfway: its answers wait (the maintenance run queues them again every
    // ten minutes) and don't use up their tries. Too long, and a teacher marks them.
    const waited = Date.now() - job.createdAt.getTime();
    if (err instanceof GraderDownError && waited < WAIT_MAX) {
      await db.update(gradingJobs).set({ status: "queued", tries: job.tries - 1, lastError: message.slice(0, 500), lockedAt: null, updatedAt: new Date() }).where(eq(gradingJobs.id, job.id));
      if (waited > WAIT_ALERT) {
        const [a] = await db.select({ attemptId: attemptAnswers.attemptId }).from(attemptAnswers).where(eq(attemptAnswers.id, answerId));
        if (a) await alertGraderDown(a.attemptId).catch((e) => console.warn("[grading] alert", e));
      }
      return "waiting";
    }
    // Over the daily AI budget: don't retry (that would spend more); a teacher marks it.
    const giveUp = job.tries >= MAX_TRIES || err instanceof AiBudgetError || err instanceof GraderDownError;
    await db
      .update(gradingJobs)
      .set({ status: giveUp ? "failed" : "queued", lastError: message.slice(0, 500), lockedAt: null, updatedAt: new Date() })
      .where(eq(gradingJobs.id, job.id));
    if (giveUp) {
      // Give up on AI: a teacher marks it. No mark until then (never a zero), so the attempt stays unfinished:
      // no leaderboard, certificate, pass mark or coach counts it.
      await db.update(attemptAnswers).set({ status: "needs_review", score: null }).where(eq(attemptAnswers.id, answerId));
      await returnAnswerShare(answerId).catch((e) => console.warn("[grading] credits", e));
      const [a] = await db.select({ attemptId: attemptAnswers.attemptId }).from(attemptAnswers).where(eq(attemptAnswers.id, answerId));
      if (a) await recomputeAttempt(a.attemptId);
      return "done";
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ maintenance (cron) */

/** Auto-submit attempts whose time ran out, and re-queue grading jobs that got stuck. */
export async function runMaintenance() {
  const expired = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(and(eq(examAttempts.status, "in_progress"), lt(examAttempts.expiresAt, new Date(Date.now() - GRACE_MS))))
    .limit(200);
  const finalized = expired.length ? await finalizeAttempts(expired.map((a) => a.id)) : { done: [], failed: [] };

  const stuck = await db
    .select({ answerId: gradingJobs.answerId })
    .from(gradingJobs)
    .where(
      or(
        and(eq(gradingJobs.status, "queued"), lt(gradingJobs.updatedAt, new Date(Date.now() - 10 * 60_000))),
        and(eq(gradingJobs.status, "processing"), lt(gradingJobs.lockedAt, new Date(Date.now() - 10 * 60_000))),
      ),
    )
    .limit(500);
  if (stuck.length) {
    await db.update(gradingJobs).set({ status: "queued", updatedAt: new Date() }).where(inArray(gradingJobs.answerId, stuck.map((s) => s.answerId)));
    await enqueueGrading(stuck.map((s) => s.answerId));
  }
  await purgeUsedTokens().catch(() => {});
  const guestsPurged = await purgeGuestAttempts(7).catch(() => 0);
  await purgeViewHits().catch(() => {});
  // Keep the autopilot's copy of the live-exam schedule fresh (the database is awake now anyway).
  await refreshExamSchedule().catch((err) => console.warn("[autopilot] schedule", err));
  await db.execute(sql`delete from ai_calls where created_at < now() - interval '90 days'`).catch(() => {});
  const views = await flushViews().catch((err) => {
    console.error("[views] flush failed", err);
    return -1;
  });
  // Old attempt details to R2 (only once an admin has turned it on; see lib/exam/archive.ts).
  const archive = await runArchive().catch((err) => {
    console.error("[archive] run failed", err);
    return null;
  });
  return { guestsPurged, autoSubmitted: finalized.done.length, requeued: stuck.length, views, archive };
}
