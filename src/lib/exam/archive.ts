import "server-only";

import { and, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, gradingResults, gradingReviews } from "@/lib/db/schema";
import { opsStore } from "@/lib/ops/store";
import { getText, putText } from "@/lib/storage/r2";

import { allFinal, ARCHIVE_FORMAT, archiveKey, type ArchivedAnswer, type ArchiveFile, cutoffs, normalizeRetention, parseArchive, type Retention, sha256Hex } from "./archive-core";

/*
 * Old attempt details move from Neon to the private R2 bucket (decision of 8 Dec 2026):
 * by default practice after 180 days, live after 12 months; the owner sets both on Admin → Usage → Database. Neon keeps the attempt row (scores, layout, rank)
 * and a pointer with the file's SHA-256. Order, every time: write the file → read it back → checksum
 * matches → only then delete the answer rows (their grading jobs, results and reviews go with them and
 * are inside the file). Reading an archived result fetches and verifies the file; staff can restore it.
 * Off until an admin turns it on (Usage → Database).
 */

const SETTINGS = "archive.settings";
const LAST_RUN = "archive.lastRun";

export type ArchiveSettings = { enabled: boolean } & Retention;
export type ArchiveRun = { at: string; archived: number; skipped: number; failed: number; errors: string[]; ms: number };

export async function getArchiveSettings(): Promise<ArchiveSettings> {
  const stored = await opsStore().get<Partial<ArchiveSettings>>(SETTINGS);
  return { enabled: stored?.enabled === true, ...normalizeRetention(stored) };
}

export async function setArchiveEnabled(enabled: boolean): Promise<void> {
  const cur = await getArchiveSettings();
  await opsStore().put(SETTINGS, { ...cur, enabled });
}

/** How long attempt details stay in Postgres before moving to R2 (values are clamped to the allowed range). */
export async function setArchiveRetention(retention: Retention): Promise<ArchiveSettings> {
  const cur = await getArchiveSettings();
  const next = { ...cur, ...normalizeRetention(retention) };
  await opsStore().put(SETTINGS, next);
  return next;
}

export async function lastArchiveRun(): Promise<ArchiveRun | null> {
  return opsStore().get<ArchiveRun>(LAST_RUN);
}

function dueWhere(now: Date, retention: Retention) {
  const c = cutoffs(now, retention);
  return and(
    isNull(examAttempts.archivedAt),
    eq(examAttempts.status, "graded"),
    isNotNull(examAttempts.userId),
    or(and(eq(exams.mode, "practice"), lt(examAttempts.submittedAt, c.practice)), and(eq(exams.mode, "live"), lt(examAttempts.submittedAt, c.live))),
  );
}

/** How many attempts are waiting, and how many are archived already. */
export async function archiveCounts(now = new Date(), retention?: Retention) {
  const r = retention ?? (await getArchiveSettings());
  const [due] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(dueWhere(now, r));
  const [done] = await db.select({ n: sql<number>`count(*)::int` }).from(examAttempts).where(isNotNull(examAttempts.archivedAt));
  return { due: due?.n ?? 0, archived: done?.n ?? 0 };
}

type Outcome = "archived" | "skipped";

/** Archive one attempt. Returns "skipped" when it isn't final yet or another run got there first. */
export async function archiveAttempt(attemptId: string): Promise<Outcome> {
  const [attempt] = await db.select().from(examAttempts).where(eq(examAttempts.id, attemptId));
  if (!attempt || attempt.archivedAt || attempt.status !== "graded" || !attempt.userId || !attempt.submittedAt) return "skipped";
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId));
  if (!allFinal(answers)) return "skipped";
  const ids = answers.map((a) => a.id);
  const [results, reviews] = ids.length
    ? await Promise.all([
        db.select().from(gradingResults).where(inArray(gradingResults.answerId, ids)),
        db.select().from(gradingReviews).where(inArray(gradingReviews.answerId, ids)),
      ])
    : [[], []];

  const file: ArchiveFile = {
    format: ARCHIVE_FORMAT,
    attemptId,
    examId: attempt.examId,
    userId: attempt.userId,
    archivedAt: new Date().toISOString(),
    answers: answers.map(
      (a): ArchivedAnswer => ({
        id: a.id,
        questionId: a.questionId,
        response: a.response,
        savedAt: a.savedAt.toISOString(),
        score: a.score,
        maxScore: a.maxScore,
        status: a.status,
        gradedBy: a.gradedBy,
        feedback: a.feedback,
        timeSpentMs: a.timeSpentMs,
        flagged: a.flagged,
      }),
    ),
    gradingResults: results as unknown as Record<string, unknown>[],
    gradingReviews: reviews as unknown as Record<string, unknown>[],
  };
  const text = JSON.stringify(file);
  const sha = await sha256Hex(text);
  const key = archiveKey(attemptId, attempt.submittedAt);

  await putText("private", key, text, "application/json", { sha256: sha, attempt: attemptId });
  const back = await getText("private", key);
  if (back == null) throw new Error(`archive ${key} not readable after writing`);
  await parseArchive(back, { attemptId, sha256: sha }); // throws on any mismatch: nothing is deleted

  return db.transaction(async (tx) => {
    const [claimed] = await tx
      .update(examAttempts)
      .set({ archivedAt: new Date(), archiveKey: key, archiveSha256: sha })
      .where(and(eq(examAttempts.id, attemptId), isNull(examAttempts.archivedAt)))
      .returning({ id: examAttempts.id });
    if (!claimed) return "skipped" as const;
    // Only the rows that went into the file (a row added since would make the counts differ: keep everything).
    const gone = await tx
      .delete(attemptAnswers)
      .where(and(eq(attemptAnswers.attemptId, attemptId), ids.length ? inArray(attemptAnswers.id, ids) : sql`false`))
      .returning({ id: attemptAnswers.id });
    const [left] = await tx.select({ n: sql<number>`count(*)::int` }).from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId));
    if (gone.length !== ids.length || (left?.n ?? 0) > 0) throw new Error(`answers of ${attemptId} changed during archiving`);
    return "archived" as const;
  });
}

/** The archived file of an attempt, verified. */
export async function readArchive(attempt: { id: string; archiveKey: string | null; archiveSha256: string | null }): Promise<ArchiveFile> {
  if (!attempt.archiveKey || !attempt.archiveSha256) throw new Error(`attempt ${attempt.id} is not archived`);
  const text = await getText("private", attempt.archiveKey);
  if (text == null) throw new Error(`archive file ${attempt.archiveKey} is missing`);
  return parseArchive(text, { attemptId: attempt.id, sha256: attempt.archiveSha256 });
}

/** Answer rows as the result page reads them, from an archived attempt. */
export async function archivedAnswers(attempt: { id: string; archiveKey: string | null; archiveSha256: string | null }) {
  const file = await readArchive(attempt);
  return file.answers.map((a) => ({
    ...a,
    attemptId: attempt.id,
    savedAt: new Date(a.savedAt),
    response: a.response as (typeof attemptAnswers.$inferSelect)["response"],
    status: a.status as (typeof attemptAnswers.$inferSelect)["status"],
    gradedBy: a.gradedBy as (typeof attemptAnswers.$inferSelect)["gradedBy"],
  }));
}

const date = (v: unknown) => (v == null ? null : new Date(String(v)));

/** Put an archived attempt's answers back into Neon (a complaint, a teacher review, a re-mark). The R2 file is kept. */
export async function restoreAttempt(attemptId: string): Promise<{ ok: true; answers: number } | { ok: false; error: string }> {
  const [attempt] = await db.select().from(examAttempts).where(eq(examAttempts.id, attemptId));
  if (!attempt) return { ok: false, error: "not_found" };
  if (!attempt.archivedAt) return { ok: false, error: "not_archived" };
  const file = await readArchive(attempt);
  await db.transaction(async (tx) => {
    if (file.answers.length) {
      await tx
        .insert(attemptAnswers)
        .values(
          file.answers.map((a) => ({
            id: a.id,
            attemptId,
            questionId: a.questionId,
            response: a.response as (typeof attemptAnswers.$inferInsert)["response"],
            savedAt: new Date(a.savedAt),
            score: a.score,
            maxScore: a.maxScore,
            status: a.status as (typeof attemptAnswers.$inferInsert)["status"],
            gradedBy: a.gradedBy as (typeof attemptAnswers.$inferInsert)["gradedBy"],
            feedback: a.feedback,
            timeSpentMs: a.timeSpentMs,
            flagged: a.flagged,
          })),
        )
        .onConflictDoNothing();
    }
    if (file.gradingResults.length) {
      await tx
        .insert(gradingResults)
        .values(file.gradingResults.map((r) => ({ ...(r as typeof gradingResults.$inferInsert), createdAt: date(r.createdAt) ?? new Date() })))
        .onConflictDoNothing();
    }
    if (file.gradingReviews.length) {
      await tx
        .insert(gradingReviews)
        .values(file.gradingReviews.map((r) => ({ ...(r as typeof gradingReviews.$inferInsert), createdAt: date(r.createdAt) ?? new Date() })))
        .onConflictDoNothing();
    }
    await tx.update(examAttempts).set({ archivedAt: null, archiveKey: null, archiveSha256: null }).where(eq(examAttempts.id, attemptId));
  });
  return { ok: true, answers: file.answers.length };
}

/**
 * One archive pass (cron, or "Run now" in admin): oldest first, a few at a time, stops after `budgetMs`
 * so a run never holds the Worker long. Does nothing while archiving is turned off, unless forced.
 */
export async function runArchive(opts: { limit?: number; budgetMs?: number; force?: boolean } = {}): Promise<ArchiveRun | { off: true }> {
  const settings = await getArchiveSettings();
  if (!opts.force && !settings.enabled) return { off: true };
  const started = Date.now();
  const now = new Date();
  const due = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(dueWhere(now, settings))
    .orderBy(examAttempts.submittedAt)
    .limit(opts.limit ?? 500);

  const run: ArchiveRun = { at: now.toISOString(), archived: 0, skipped: 0, failed: 0, errors: [], ms: 0 };
  const budget = opts.budgetMs ?? 20_000;
  for (let i = 0; i < due.length && Date.now() - started < budget; i += 8) {
    const batch = due.slice(i, i + 8);
    const results = await Promise.allSettled(batch.map((d) => archiveAttempt(d.id)));
    results.forEach((r, j) => {
      if (r.status === "fulfilled") run[r.value]++;
      else {
        run.failed++;
        if (run.errors.length < 5) run.errors.push(`${batch[j]!.id}: ${String(r.reason).slice(0, 160)}`);
      }
    });
  }
  run.ms = Date.now() - started;
  await opsStore().put(LAST_RUN, run).catch(() => false);
  if (run.failed) console.error("[archive] failures", run.errors);
  return run;
}
