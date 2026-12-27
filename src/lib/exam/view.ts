import "server-only";

import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { archivedAnswers } from "./archive";
import { verifiedPastPapers } from "./bank";
import { answerKeys, attemptAnswers, examAttempts, exams, questionBookmarks, questionOptions, questions, rubrics, type AnswerResponse, type QuestionDisplay } from "@/lib/db/schema";
import { acceptedPerGap, usesBlanks } from "./blanks";

import { isFail, liveEnabled, withLive, type LiveAnswer } from "./live";
import { isGuest, ownerWhere } from "./owner";
import { forgetPaper, getPaper } from "./paper";
import { finalizeAttempts, GRACE_MS } from "./service";

/*
 * What the exam page may show. While an attempt is running, correct answers and
 * explanations are never sent to the browser.
 */

export type ViewQuestion = {
  id: string;
  type: string;
  stem: string;
  /** Word table, drag pieces, information table, flow chart or ordering (never contains answers). */
  display: QuestionDisplay | null;
  marks: number;
  partLabel: string | null;
  parentId: string | null;
  parentStem: string | null;
  options: { id: string; text: string; isCorrect?: boolean; matchKey?: string | null; explanation?: string | null }[];
  /** The question's language ("bn" | "en"): option letters and gap labels follow it, not the page. */
  language: string;
  /** Matching questions: the right-hand answers, shuffled (the pairing itself is never sent). */
  choices?: string[];
  response: AnswerResponse | null;
  timeSpentMs: number;
  flagged: boolean;
  topic: string | null;
  // Only after submission:
  /** Where it belongs in the syllabus, for "practise this chapter". */
  place?: { subjectId: string; chapterId: string | null; subjectBn: string; subjectEn: string | null; chapterBn: string | null; chapterEn: string | null } | null;
  score?: number | null;
  status?: string;
  feedback?: string | null;
  explanation?: string | null;
  /** A verified past-paper source ("SSC · dhaka · 2023"), shown with the result. */
  pastPaper?: { authority: string | null; exam: string | null; year: number | null } | null;
  correctText?: string | null;
  /** correctText is a written question's model answer (Markdown). */
  model?: boolean;
  /** Gap questions after submission: the accepted answers of each gap. */
  gapKey?: string[][] | null;
  /** Gap questions after submission: a short explanation per gap (gap 1 = [0]). */
  gapNotes?: string[] | null;
  saved?: boolean;
};

async function attemptRow(attemptId: string, userId: string) {
  const [row] = await db
    .select({ attempt: examAttempts, exam: exams })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.id, attemptId), ownerWhere(userId)));
  return row ?? null;
}

export async function getAttemptView(attemptId: string, userId: string) {
  let row = await attemptRow(attemptId, userId);
  if (!row) return null;

  if (row.attempt.status === "in_progress") {
    const now = Date.now();
    if (liveEnabled()) {
      // Answers live in the attempt's Durable Object until the submit queue writes them.
      const snap = await withLive(attemptId, (s) => s.snapshot(userId));
      if (snap && isFail(snap) && snap.error === "not_yours") return null;
      const open = !!snap && !isFail(snap) && snap.status === "open" && row.attempt.expiresAt.getTime() > now;
      if (!open) return { ...emptyView(row), finalizing: true };
      return runningView(row, (snap as { answers: LiveAnswer[] }).answers);
    }
    if (row.attempt.expiresAt.getTime() > now) {
      const answers = await db
        .select({ questionId: attemptAnswers.questionId, response: attemptAnswers.response, timeSpentMs: attemptAnswers.timeSpentMs, flagged: attemptAnswers.flagged })
        .from(attemptAnswers)
        .where(eq(attemptAnswers.attemptId, attemptId));
      return runningView(row, answers);
    }
    // Time ran out and nobody submitted (no Workers queue here): finish it now.
    if (row.attempt.expiresAt.getTime() + GRACE_MS < now) {
      await finalizeAttempts([attemptId]);
      row = (await attemptRow(attemptId, userId))!;
    }
  }
  return finishedView(row, userId);
}

type Row = NonNullable<Awaited<ReturnType<typeof attemptRow>>>;

function emptyView({ attempt, exam }: Row) {
  return {
    attempt,
    exam,
    questions: [] as ViewQuestion[],
    running: false,
    resultsHidden: false,
    negative: false,
    finalizing: false,
    serverNow: new Date().toISOString(),
  };
}

/** A running attempt: the question paper from the per-exam cache, the student's answers, no keys. */
async function runningView(row: Row, answers: LiveAnswer[]) {
  const { attempt } = row;
  const ids = attempt.layout.questions;
  let paper = await getPaper(attempt.examId);
  if (paper && ids.some((id) => !paper!.questions.has(id))) {
    forgetPaper(attempt.examId); // cached before a late edit: read again once
    paper = await getPaper(attempt.examId);
  }
  if (!paper) return { ...emptyView(row), finalizing: true };
  const byId = new Map(answers.map((a) => [a.questionId, a]));
  const questions: ViewQuestion[] = ids.flatMap((id) => {
    const q = paper!.questions.get(id);
    if (!q) return [];
    const a = byId.get(id);
    const all = paper!.options.get(id) ?? [];
    const options = (attempt.layout.options[id] ?? [])
      .map((oid) => all.find((o) => o.id === oid))
      .filter((o): o is (typeof all)[number] => !!o)
      .map((o) => ({ id: o.id, text: o.text }));
    const choices =
      q.type === "matching" ? [...new Set(all.filter((o) => o.matchKey).map((o) => o.matchKey!))].sort((x, y) => hash(x + attempt.id) - hash(y + attempt.id)) : undefined;
    return [
      {
        id: q.id,
        type: q.type,
        stem: q.stem,
        display: q.display ?? null,
        marks: attempt.layout.marks?.[id] ?? q.marks,
        partLabel: q.partLabel,
        parentId: q.parentId,
        parentStem: q.parentId ? (paper!.questions.get(q.parentId)?.stem ?? null) : null,
        language: q.language,
        options,
        choices,
        response: a?.response ?? null,
        timeSpentMs: a?.timeSpentMs ?? 0,
        flagged: a?.flagged ?? false,
        topic: q.topic,
      },
    ];
  });
  const negative = attempt.layout.negative != null ? attempt.layout.negative > 0 : ids.some((id) => (paper!.questions.get(id)?.negativeMarks ?? 0) > 0);
  return { ...emptyView(row), questions, running: true, negative };
}

/** Subject and chapter of questions; a part has its question's. */
async function placesOf(ids: string[]) {
  const out = new Map<string, NonNullable<ViewQuestion["place"]>>();
  if (!ids.length) return out;
  const rows = await db.execute<{ id: string; sid: string; cid: string | null; sbn: string; sen: string | null; cbn: string | null; cen: string | null }>(sql`
    select q.id, s.id as sid, c.id as cid, s.name_bn as sbn, s.name_en as sen, c.name_bn as cbn, c.name_en as cen
    from questions q left join questions p on p.id = q.parent_id
    join subjects s on s.id = coalesce(q.subject_id, p.subject_id) left join chapters c on c.id = coalesce(q.chapter_id, p.chapter_id)
    where q.id in (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})`);
  for (const r of rows) out.set(r.id, { subjectId: r.sid, chapterId: r.cid, subjectBn: r.sbn, subjectEn: r.sen, chapterBn: r.cbn, chapterEn: r.cen });
  return out;
}

async function finishedView(row: Row, userId: string) {
  const { attempt, exam } = row;
  const attemptId = attempt.id;
  const finished = attempt.status !== "in_progress";

  const ids = attempt.layout.questions;
  // Independent reads run together (one round trip's wait instead of six).
  const none = Promise.resolve([] as never[]);
  const [qs, opts, answers, keys, models, saved] = await Promise.all([
    ids.length ? db.select().from(questions).where(inArray(questions.id, ids)) : none,
    ids.length ? db.select().from(questionOptions).where(inArray(questionOptions.questionId, ids)) : none,
    // Archived attempts (lib/exam/archive.ts) read their answers from the verified R2 file.
    attempt.archivedAt ? archivedAnswers(attempt) : db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId)),
    // After submission: the accepted answer / model answer and the student's saved questions.
    finished && ids.length ? db.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)) : none,
    finished && ids.length
      ? db.select({ questionId: rubrics.questionId, modelAnswer: rubrics.modelAnswer, version: rubrics.version }).from(rubrics).where(inArray(rubrics.questionId, ids)).orderBy(desc(rubrics.version))
      : none,
    finished && ids.length && !isGuest(userId) ? db.select({ q: questionBookmarks.questionId }).from(questionBookmarks).where(and(eq(questionBookmarks.userId, userId), isNull(questionBookmarks.trashedAt), inArray(questionBookmarks.questionId, ids))) : none,
  ]);
  const parentIds = [...new Set(qs.map((q) => q.parentId).filter((x): x is string => !!x))];
  const papers = finished ? await verifiedPastPapers([...new Set([...ids, ...parentIds])]) : new Map();
  const places = finished ? await placesOf(ids) : new Map<string, NonNullable<ViewQuestion["place"]>>();
  const parents = parentIds.length ? await db.select({ id: questions.id, stem: questions.stem }).from(questions).where(inArray(questions.id, parentIds)) : [];

  const view: ViewQuestion[] = ids
    .map((id) => {
      const q = qs.find((x) => x.id === id);
      if (!q) return null;
      const a = answers.find((x) => x.questionId === id);
      const order = attempt.layout.options[id] ?? [];
      const options = order
        .map((oid) => opts.find((o) => o.id === oid))
        .filter((o): o is (typeof opts)[number] => !!o)
        .map((o) => ({ id: o.id, text: o.text, ...(finished ? { isCorrect: o.isCorrect, matchKey: o.matchKey } : {}) }));
      const choices =
        q.type === "matching"
          ? [...new Set(opts.filter((o) => o.questionId === q.id && o.matchKey).map((o) => o.matchKey!))].sort((a, b) => hash(a + attempt.id) - hash(b + attempt.id))
          : undefined;
      const v: ViewQuestion = {
        id: q.id,
        type: q.type,
        stem: q.stem,
        display: q.display ?? null,
        marks: a?.maxScore ?? q.marks,
        partLabel: q.partLabel,
        parentId: q.parentId,
        parentStem: parents.find((p) => p.id === q.parentId)?.stem ?? null,
        language: q.language,
        options,
        choices,
        response: a?.response ?? null,
        timeSpentMs: a?.timeSpentMs ?? 0,
        flagged: a?.flagged ?? false,
        topic: q.topic,
      };
      if (finished) {
        const k = keys.find((x) => x.questionId === id);
        const correctText = k ? (k.numericValue != null ? String(k.numericValue) : (k.accepted?.[0] ?? null)) : (models.find((m) => m.questionId === id)?.modelAnswer || null);
        const gapKey = usesBlanks(q) ? acceptedPerGap(k?.accepted) : null;
        const gapNotes = gapKey && k?.gapNotes?.some((x) => x.trim()) ? k.gapNotes : null;
        Object.assign(v, { place: places.get(id) ?? null, gapKey, gapNotes, score: a?.score ?? null, status: a?.status, feedback: a?.feedback, explanation: q.explanation, correctText: gapKey ? null : correctText, model: !k && !!correctText, saved: saved.some((x) => x.q === id), pastPaper: papers.get(id) ?? (q.parentId ? papers.get(q.parentId) : null) ?? null });
      }
      return v;
    })
    .filter((x): x is ViewQuestion => !!x);

  const running = attempt.status === "in_progress" && attempt.expiresAt.getTime() > Date.now();
  const resultsHidden = !running && !!exam.resultPublishAt && exam.resultPublishAt.getTime() > Date.now();
  // Hidden results: send no scores, keys or feedback at all.
  const safe: ViewQuestion[] = resultsHidden
    ? view.map((q) => ({ ...q, options: q.options.map(({ id, text }) => ({ id, text })), score: null, feedback: null, explanation: null, correctText: null, model: false, gapKey: null, gapNotes: null }))
    : view;
  const negative = qs.some((q) => Number(q.negativeMarks) > 0);
  return { attempt, exam, questions: safe, running, resultsHidden, negative, finalizing: false, serverNow: new Date().toISOString() };
}

export async function listMyAttempts(userId: string) {
  return db
    .select({
      attempt: examAttempts,
      title: exams.title,
      slug: exams.slug,
      resultPublishAt: exams.resultPublishAt,
      passMarks: exams.passMarks,
      mode: exams.mode,
      custom: exams.custom,
      examStatus: exams.status,
      // An answer waits for a teacher's mark or for credits: the result is incomplete, not being graded.
      incomplete: sql<boolean>`${examAttempts.status} = 'grading' and exists (select 1 from attempt_answers aa where aa.attempt_id = ${examAttempts.id} and aa.status in ('needs_review', 'waiting') and aa.score is null)`,
    })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.userId, userId), isNull(examAttempts.hiddenAt)))
    .orderBy(desc(examAttempts.startedAt))
    .limit(200);
}

/** Right, wrong, left out and waiting answers of each result, and its marks by subject (for "My results"). Give only published ones. */
export async function resultParts(ids: string[]): Promise<Map<string, { counts: { right: number; wrong: number; skipped: number; pending: number }; subjects: { id: string; bn: string; en: string | null; score: number; max: number }[] }>> {
  const out: Awaited<ReturnType<typeof resultParts>> = new Map();
  if (!ids.length) return out;
  const rows = await db.execute<{ attempt: string; id: string | null; bn: string | null; en: string | null; r: number; w: number; s: number; p: number; score: number; max: number }>(sql`
    select aa.attempt_id as attempt, s.id, s.name_bn as bn, s.name_en as en,
      count(*) filter (where aa.status = 'graded' and coalesce(aa.score, 0) >= aa.max_score)::int as r,
      count(*) filter (where aa.status = 'graded' and coalesce(aa.score, 0) < aa.max_score)::int as w,
      count(*) filter (where aa.status = 'unanswered')::int as s,
      count(*) filter (where aa.status not in ('graded', 'unanswered'))::int as p,
      coalesce(sum(greatest(aa.score, 0)), 0)::float as score, sum(aa.max_score)::float as max
    from attempt_answers aa
    join questions q on q.id = aa.question_id
    left join questions pq on pq.id = q.parent_id
    left join subjects s on s.id = coalesce(q.subject_id, pq.subject_id)
    where aa.attempt_id in (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
    group by aa.attempt_id, s.id`);
  for (const r of rows) {
    const x = out.get(r.attempt) ?? { counts: { right: 0, wrong: 0, skipped: 0, pending: 0 }, subjects: [] };
    x.counts.right += r.r;
    x.counts.wrong += r.w;
    x.counts.skipped += r.s;
    x.counts.pending += r.p;
    if (r.id) x.subjects.push({ id: r.id, bn: r.bn!, en: r.en, score: r.score, max: r.max });
    out.set(r.attempt, x);
  }
  return out;
}

/** The finished result of the same exam just before this one, to compare with. */
export async function resultBefore(a: { id: string; examId: string; userId: string | null; startedAt: Date }) {
  if (!a.userId) return null;
  const [r] = await db
    .select({ id: examAttempts.id, score: examAttempts.totalScore, max: examAttempts.maxScore, startedAt: examAttempts.startedAt, submittedAt: examAttempts.submittedAt })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, a.examId), eq(examAttempts.userId, a.userId), eq(examAttempts.status, "graded"), isNull(examAttempts.hiddenAt), lt(examAttempts.startedAt, a.startedAt)))
    .orderBy(desc(examAttempts.startedAt))
    .limit(1);
  if (!r || !(r.max > 0)) return null;
  const parts = (await resultParts([r.id])).get(r.id);
  return { id: r.id, score: r.score, max: r.max, timeMs: r.submittedAt ? r.submittedAt.getTime() - r.startedAt.getTime() : 0, right: parts?.counts.right ?? null };
}

export async function findOpenAttempt(examId: string, userId: string) {
  const [a] = await db
    .select({ id: examAttempts.id, expiresAt: examAttempts.expiresAt })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress")))
    .limit(1);
  return a && a.expiresAt.getTime() > Date.now() ? a : null;
}

/** Small stable hash so each attempt sees the matching choices in its own fixed order. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}
