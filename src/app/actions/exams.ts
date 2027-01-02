"use server";

import { and, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { addNode } from "@/lib/syllabus";
import { logActivity } from "@/lib/audit";
import { examCapacity, instructorsPublishQuestions, questionCapacity } from "@/lib/auth/capacity";
import { canEditExam, canEditQuestion, NOT_YOURS } from "@/lib/auth/ownership";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import {
  answerKeys,
  attemptAnswers,
  examAttempts,
  examQuestions,
  exams,
  examSlots,
  competitionCertificates,
  gradingReviews,
  questionOptions,
  questions,
  questionSources,
  rubrics,
} from "@/lib/db/schema";
import { fillMissingHashes, findDuplicates, refreshHash, saveRevision, type DuplicateHit } from "@/lib/exam/bank";
import { sameQuestions } from "@/lib/meaning/questions";
import { correctVerdict } from "@/lib/exam/check-grader";
import { lackingCriteria } from "@/lib/exam/criteria-guard";
import { questionHash } from "@/lib/exam/dedupe";
import { curriculum } from "@/lib/admin/queries";
import { rowsToQuestions, type Lookup } from "@/lib/exam/csv";
import { refreshExamSchedule } from "@/lib/autopilot/schedule";
import { recomputeAttempt } from "@/lib/exam/service";
import { QuestionInput, STIMULUS_TYPES, type QuestionPayload } from "@/lib/exam/question-input";
import { forgetPaper } from "@/lib/exam/paper";
import { issueCertificates, setJoinCode } from "@/lib/exam/competition";
import { slotProblem } from "@/lib/exam/slot-rules";
import { keepChecks, sameCriteria } from "@/lib/grading/checks";
import { slugify } from "@/lib/slug";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Rubric = NonNullable<ReturnType<typeof QuestionInput.parse>["rubric"]>;
type Key = NonNullable<ReturnType<typeof QuestionInput.parse>["key"]>;
type Sources = ReturnType<typeof QuestionInput.parse>["sources"];

/** Replace a question's sources; "verified" records who checked it against the source, and when. */
async function writeSources(tx: Tx, questionId: string, list: Sources, userId: string) {
  const old = await tx.select({ id: questionSources.id, verifiedAt: questionSources.verifiedAt }).from(questionSources).where(eq(questionSources.questionId, questionId));
  const keep: string[] = [];
  for (const s of list) {
    const prev = s.id ? old.find((o) => o.id === s.id) : undefined;
    const v = {
      kind: s.kind,
      authority: s.authority || null,
      exam: s.exam || null,
      year: s.year ?? null,
      paperRef: s.paperRef || null,
      fileKey: s.fileKey || null,
      page: s.page ?? null,
      note: s.note || null,
      ...(s.verified ? (prev?.verifiedAt ? {} : { verifiedBy: userId, verifiedAt: new Date() }) : { verifiedBy: null, verifiedAt: null }),
    };
    if (prev) {
      await tx.update(questionSources).set(v).where(eq(questionSources.id, prev.id));
      keep.push(prev.id);
    } else keep.push((await tx.insert(questionSources).values({ questionId, ...v, createdBy: userId }).returning({ id: questionSources.id }))[0].id);
  }
  await tx.delete(questionSources).where(and(eq(questionSources.questionId, questionId), keep.length ? notInArray(questionSources.id, keep) : undefined));
}

/* ------------------------------------------------------------------ question bank (teacher+) */

async function writeKey(tx: Tx, questionId: string, key: Key | undefined) {
  if (!key) {
    await tx.delete(answerKeys).where(eq(answerKeys.questionId, questionId));
    return;
  }
  const values = {
    accepted: key.accepted,
    patterns: key.patterns,
    numericValue: key.numericValue ?? null,
    tolerance: key.tolerance,
    caseSensitive: key.caseSensitive,
    partialCredit: key.partialCredit,
    gapNotes: key.gapNotes ?? [],
    gapMarks: key.gapMarks ?? [],
  };
  await tx.insert(answerKeys).values({ questionId, ...values }).onConflictDoUpdate({ target: answerKeys.questionId, set: values });
}

/** Options: update by id (answers point at option ids), add new ones, remove the rest. */
async function writeOptions(tx: Tx, questionId: string, options: { id?: string; text: string; isCorrect: boolean; matchKey?: string; explanation?: string }[]) {
  const keepIds: string[] = [];
  for (const [i, o] of options.entries()) {
    const v = { text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey || null, explanation: o.explanation?.trim() || null, sort: i };
    if (o.id) {
      const r = await tx.update(questionOptions).set(v).where(and(eq(questionOptions.id, o.id), eq(questionOptions.questionId, questionId))).returning({ id: questionOptions.id });
      if (r.length) keepIds.push(o.id);
      else keepIds.push((await tx.insert(questionOptions).values({ questionId, ...v }).returning({ id: questionOptions.id }))[0].id);
    } else keepIds.push((await tx.insert(questionOptions).values({ questionId, ...v }).returning({ id: questionOptions.id }))[0].id);
  }
  await tx.delete(questionOptions).where(and(eq(questionOptions.questionId, questionId), keepIds.length ? notInArray(questionOptions.id, keepIds) : undefined));
}

/** A new rubric version only when something changed (old grades keep pointing at their version). */
async function writeRubric(tx: Tx, questionId: string, rubric: Rubric | undefined, userId: string) {
  if (!rubric || (!rubric.modelAnswer && rubric.keyPoints.length === 0 && rubric.criteria.length === 0)) return;
  const [latest] = await tx.select().from(rubrics).where(eq(rubrics.questionId, questionId)).orderBy(desc(rubrics.version)).limit(1);
  const next = {
    modelAnswer: rubric.modelAnswer,
    keyPoints: rubric.keyPoints,
    criteria: keepChecks(rubric.criteria, latest?.criteria),
    acceptedAlternatives: rubric.acceptedAlternatives || null,
    deductions: rubric.deductions || null,
  };
  if (
    latest &&
    latest.modelAnswer === next.modelAnswer &&
    JSON.stringify(latest.keyPoints) === JSON.stringify(next.keyPoints) &&
    sameCriteria(latest.criteria, next.criteria) &&
    (latest.acceptedAlternatives ?? null) === next.acceptedAlternatives &&
    (latest.deductions ?? null) === next.deductions
  )
    return;
  await tx.insert(rubrics).values({ questionId, version: (latest?.version ?? 0) + 1, ...next, createdBy: userId });
}

async function isReferenced(tx: Tx | typeof db, questionId: string) {
  const [a] = await tx.select({ n: sql<number>`count(*)::int` }).from(attemptAnswers).where(eq(attemptAnswers.questionId, questionId));
  if ((a?.n ?? 0) > 0) return true;
  // Running attempts keep their answers in a Durable Object until submission (lib/exam/live.ts):
  // a question (or its stimulus) in an exam that has any attempt counts as used too.
  const [b] = await tx.execute<{ n: number }>(sql`
    select count(*)::int as n from exam_questions eq
    where eq.question_id in (select ${questionId}::uuid union select parent_id from questions where id = ${questionId}::uuid and parent_id is not null)
      and exists (select 1 from exam_attempts ea where ea.exam_id = eq.exam_id)`);
  return (b?.n ?? 0) > 0;
}

type ParsedQuestion = ReturnType<typeof QuestionInput.parse>;

/** Insert or update a validated question with its options, key, rubric and parts. */
async function persistQuestion(q: ParsedQuestion, userId: string): Promise<string> {
  const stimulus = STIMULUS_TYPES.includes(q.type);

  return db.transaction(async (tx) => {
    const base = {
      type: q.type,
      evaluation: stimulus ? ("ai" as const) : q.evaluation,
      language: q.language,
      levelId: q.levelId ?? null,
      subjectId: q.subjectId ?? null,
      chapterId: q.chapterId ?? null,
      topic: q.topic || null,
      stem: q.stem,
      display: stimulus ? null : (q.display ?? null),
      marks: stimulus ? q.parts.reduce((s, p) => s + p.marks, 0) : q.marks,
      negativeMarks: q.negativeMarks,
      difficulty: q.difficulty,
      board: q.board || null,
      examYear: q.examYear ?? null,
      explanation: q.explanation || null,
      status: q.status,
      updatedAt: new Date(),
    };
    let qid = q.id;
    if (qid) {
      const [old] = await tx.select({ type: questions.type }).from(questions).where(eq(questions.id, qid));
      if (!old) throw new Error("Question not found");
      if (old.type !== q.type && (await isReferenced(tx, qid))) throw new Error("This question has been answered in exams; its type can't change. Duplicate it instead.");
      await saveRevision(tx, qid, userId, q.reason);
      await tx.update(questions).set(base).where(eq(questions.id, qid));
    } else {
      [{ id: qid }] = await tx.insert(questions).values({ ...base, createdBy: userId }).returning({ id: questions.id });
    }

    await writeOptions(tx, qid!, q.options);

    if (!stimulus) {
      await writeKey(tx, qid!, q.key);
      await writeRubric(tx, qid!, q.rubric, userId);
    }

    // Parts (সৃজনশীল / comprehension).
    const keepParts: string[] = [];
    for (const [i, p] of q.parts.entries()) {
      const v = {
        parentId: qid!,
        partLabel: p.partLabel,
        sort: i,
        type: p.type,
        evaluation: p.evaluation,
        language: q.language,
        stem: p.stem,
        display: p.display ?? null,
        marks: p.marks,
        levelId: base.levelId,
        subjectId: base.subjectId,
        chapterId: base.chapterId,
        difficulty: q.difficulty,
        status: q.status,
        updatedAt: new Date(),
      };
      let pid = p.id;
      if (pid) {
        const r = await tx.update(questions).set(v).where(and(eq(questions.id, pid), eq(questions.parentId, qid!))).returning({ id: questions.id });
        if (!r.length) pid = undefined;
      }
      if (!pid) [{ id: pid }] = await tx.insert(questions).values({ ...v, createdBy: userId }).returning({ id: questions.id });
      keepParts.push(pid!);
      await writeOptions(tx, pid!, p.options);
      await writeKey(tx, pid!, p.key);
      await writeRubric(tx, pid!, p.rubric, userId);
    }
    const removed = await tx
      .select({ id: questions.id })
      .from(questions)
      .where(and(eq(questions.parentId, qid!), keepParts.length ? notInArray(questions.id, keepParts) : undefined));
    for (const r of removed) {
      // Parts already answered are detached and retired instead of deleted (results keep working).
      if (await isReferenced(tx, r.id)) await tx.update(questions).set({ parentId: null, status: "retired" }).where(eq(questions.id, r.id));
      else await tx.delete(questions).where(eq(questions.id, r.id));
    }
    await writeSources(tx, qid!, q.sources, userId);
    await refreshHash(tx, qid!);
    return qid!;
  });
}

export type SaveQuestionResult = ActionState & { duplicates?: { exact: DuplicateHit[]; near: DuplicateHit[] } };

/**
 * Save from the editor. A new question, or one whose text or options changed, is first compared with the bank:
 * exact or near duplicates come back for the teacher to look at, and `force` saves anyway.
 */
export async function saveQuestion(payload: QuestionPayload, force = false): Promise<SaveQuestionResult> {
  const user = await actionUser("teacher");
  const parsed = QuestionInput.safeParse(payload);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const q = parsed.data;
  if (q.id && !(await canEditQuestion(user, q.id))) return { error: NOT_YOURS };
  // Role capacities: may write, how many a day, and whether it goes live or waits for review.
  const qc = await questionCapacity(user, { creating: !q.id, status: q.status });
  if ("error" in qc) return { error: qc.error };
  q.status = qc.status as typeof q.status;
  if (!force) {
    const optionTexts = q.options.map((o) => o.text);
    const [stored] = q.id ? await db.select({ h: questions.textHash }).from(questions).where(eq(questions.id, q.id)) : [];
    const changed = !stored || stored.h !== (await questionHash(q.stem, optionTexts));
    if (changed) {
      const d = await findDuplicates({ id: q.id, stem: q.stem, options: optionTexts, subjectId: q.subjectId });
      // The same question in other words, which letters alone don't show (lib/meaning): advice, as the rest.
      const right = q.options.some((o) => o.isCorrect) ? q.options.filter((o) => o.isCorrect).map((o) => o.text) : (q.key?.accepted.slice(0, 1) ?? []);
      const same = await sameQuestions({ id: q.id, stem: q.stem, options: optionTexts, right, subjectId: q.subjectId }, [...d.exact, ...d.near].map((x) => x.id)).catch(() => []);
      d.near.push(...same.map((x) => ({ ...x, byMeaning: true })));
      if (d.exact.length || d.near.length) return { error: "duplicate", duplicates: { exact: d.exact, near: d.near } };
    }
  }
  const id = await persistQuestion(q, user.id);

  await logActivity(user.id, q.id ? "question.update" : "question.create", { type: "question", id }, { type: q.type });
  revalidatePath("/[lang]/admin/questions", "page");
  return { ok: true, id };
}

export async function deleteQuestion(id: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditQuestion(user, id))) return { error: NOT_YOURS };
  const parts = await db.select({ id: questions.id }).from(questions).where(eq(questions.parentId, id));
  const ids = [id, ...parts.map((p) => p.id)];
  const [used] = await db.select({ n: sql<number>`count(*)::int` }).from(attemptAnswers).where(inArray(attemptAnswers.questionId, ids));
  const [inExam] = await db.select({ n: sql<number>`count(*)::int` }).from(examQuestions).where(eq(examQuestions.questionId, id));
  if ((used?.n ?? 0) > 0 || (inExam?.n ?? 0) > 0) {
    await db.update(questions).set({ status: "retired", updatedAt: new Date() }).where(inArray(questions.id, ids));
    await logActivity(user.id, "question.retire", { type: "question", id });
    return { ok: true, error: "Used in exams — retired instead of deleted." };
  }
  await db.delete(questions).where(eq(questions.id, id));
  await logActivity(user.id, "question.delete", { type: "question", id });
  return { ok: true };
}

export async function addChapter(subjectId: string, nameBn: string, nameEn?: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  // The syllabus is public and shared: instructors pick from it, staff add to it.
  if (user.instructorOnly) return { error: "Only the Nirdeshona team can add a chapter. Pick one from the list." };
  const name = nameBn.trim();
  if (!z.uuid().safeParse(subjectId).success || name.length < 1 || name.length > 120) return { error: "invalid" };
  const row = await addNode({ subjectId, parentId: null, kind: "chapter", nameBn: name, nameEn: nameEn?.trim() || null });
  if ("error" in row) return { error: "invalid" };
  await logActivity(user.id, "chapter.create", { type: "chapter", id: row.id }, { name });
  return { ok: true, id: row.id };
}

/* ------------------------------------------------------------------ exams (teacher+) */

const dateOrNull = z
  .string()
  .optional()
  .transform((v) => (v ? new Date(v) : null))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date");

const ExamInput = z
  .object({
    id: z.string().optional().transform((v) => v || undefined).pipe(z.uuid().optional()),
    title: z.string().trim().min(3).max(200),
    slug: z.string().trim().max(80).optional(),
    description: z.string().trim().max(2000).optional(),
    locale: z.enum(["bn", "en"]),
    mode: z.enum(["live", "practice"]),
    status: z.enum(["draft", "scheduled", "open", "closed", "archived"]),
    levelId: z.string().optional().transform((v) => v || null),
    subjectId: z.string().optional().transform((v) => v || null),
    durationMinutes: z.coerce.number().int().min(1).max(600),
    startsAt: dateOrNull,
    endsAt: dateOrNull,
    resultPublishAt: dateOrNull,
    passMarks: z.string().optional().transform((v) => (v ? Number(v) : null)),
    maxAttempts: z.string().optional().transform((v) => (v ? Math.max(1, Number(v)) : null)),
    shuffleQuestions: z.preprocess((v) => v === "on", z.boolean()),
    shuffleOptions: z.preprocess((v) => v === "on", z.boolean()),
    guestAccess: z.preprocess((v) => v === "on", z.boolean()),
    preset: z.enum(["normal", "bcs"]).default("normal"),
    negativePerWrong: z
      .string()
      .optional()
      .transform((v) => (v ? Number(v) : null))
      .pipe(z.number().min(0).max(10).nullable()),
    lockAnswers: z.preprocess((v) => v === "on", z.boolean()),
    drawCount: z.string().optional().transform((v) => (v ? Math.floor(Number(v)) : null)).pipe(z.number().int().min(1).max(300).nullable()),
    attemptsPerDay: z.string().optional().transform((v) => (v ? Math.floor(Number(v)) : null)).pipe(z.number().int().min(1).max(100).nullable()),
  })
  .superRefine((e, ctx) => {
    if (e.mode === "live") {
      if (!e.startsAt || !e.endsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Live exams need a start and end time" });
      else if (e.endsAt <= e.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End must be after start" });
    }
  });

/** Datetime-local inputs are Dhaka time; convert "2026-12-05T20:00" → Date. */
function fromDhaka(form: FormData, key: string) {
  const v = String(form.get(key) ?? "");
  if (v) form.set(key, `${v}:00+06:00`);
}

export async function saveExam(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("teacher");
  for (const k of ["startsAt", "endsAt", "resultPublishAt"]) fromDhaka(form, k);
  const parsed = ExamInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: given, slug: rawSlug, ...e } = parsed.data;
  if (given && !(await canEditExam(user, given))) return { error: NOT_YOURS };
  const cap = await examCapacity(user, { creating: !given, live: e.mode === "live" });
  if (cap) return { error: cap };
  const slug = slugify(rawSlug || e.title);
  const [clash] = await db.select({ id: exams.id }).from(exams).where(eq(exams.slug, slug));
  if (clash && clash.id !== given) return { fieldErrors: { slug: "Another exam uses this slug" } };

  if (e.status === "open" || e.status === "scheduled") {
    const [{ n }] = given
      ? await db.select({ n: sql<number>`count(*)::int` }).from(examQuestions).where(eq(examQuestions.examId, given))
      : [{ n: 0 }];
    if (n === 0) return { error: "Add questions before opening the exam (save it as draft first)." };
  }
  // Guests may take practice exams only.
  // BCS live exams publish results a day after the window closes unless a time is set.
  const resultPublishAt = e.preset === "bcs" && e.mode === "live" && !e.resultPublishAt && e.endsAt ? new Date(e.endsAt.getTime() + 24 * 3600_000) : e.resultPublishAt;
  // Random mode is for practice: a live exam ranks everyone on the same paper.
  const practice = e.mode === "practice";
  const values = { ...e, resultPublishAt, guestAccess: practice && e.guestAccess, drawCount: practice ? e.drawCount : null, attemptsPerDay: practice ? e.attemptsPerDay : null, slug, description: e.description || null, updatedAt: new Date() };
  let id = given;
  if (id) await db.update(exams).set(values).where(eq(exams.id, id));
  else [{ id }] = await db.insert(exams).values({ ...values, createdBy: user.id }).returning({ id: exams.id });
  await logActivity(user.id, given ? "exam.update" : "exam.create", { type: "exam", id: id! }, { title: e.title, status: e.status });
  // The database autopilot plans around live exams: give it the new schedule.
  await refreshExamSchedule().catch(() => {});
  revalidatePath("/[lang]/exams", "page");
  return { ok: true, id: id! };
}

/** Replace the exam's question list (ordered), with optional per-question marks. */
export async function setExamQuestions(examId: string, items: { questionId: string; marksOverride?: number | null }[]): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  const parsed = z.array(z.object({ questionId: z.uuid(), marksOverride: z.number().min(0).max(100).nullable().optional() })).max(300).safeParse(items);
  if (!parsed.success || !z.uuid().safeParse(examId).success) return { error: "invalid" };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(examAttempts).where(eq(examAttempts.examId, examId));
  if (n > 0) return { error: "Students have already taken this exam; its questions are locked. Duplicate the exam to change them." };
  const unique = [...new Map(parsed.data.map((i) => [i.questionId, i])).values()];
  const found = unique.length ? await db.select({ id: questions.id, parentId: questions.parentId }).from(questions).where(inArray(questions.id, unique.map((u) => u.questionId))) : [];
  if (found.length !== unique.length || found.some((f) => f.parentId)) return { error: "Only top-level questions can be added." };
  // Questions that stay keep their pattern section (random draws per section).
  const sections = new Map((await db.select({ q: examQuestions.questionId, s: examQuestions.section }).from(examQuestions).where(eq(examQuestions.examId, examId))).map((r) => [r.q, r.s]));
  await db.transaction(async (tx) => {
    await tx.delete(examQuestions).where(eq(examQuestions.examId, examId));
    if (unique.length) await tx.insert(examQuestions).values(unique.map((u, sort) => ({ examId, questionId: u.questionId, sort, marksOverride: u.marksOverride ?? null, section: sections.get(u.questionId) ?? null })));
  });
  await logActivity(user.id, "exam.questions", { type: "exam", id: examId }, { count: unique.length });
  return { ok: true };
}

export async function duplicateExam(examId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  const [e] = await db.select().from(exams).where(eq(exams.id, examId));
  if (!e) return { error: "not found" };
  const items = await db.select().from(examQuestions).where(eq(examQuestions.examId, examId));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = e;
  const [copy] = await db
    .insert(exams)
    .values({ ...rest, title: `${e.title} (copy)`, slug: `${e.slug}-copy-${Date.now().toString(36)}`, status: "draft", createdBy: user.id, grader: null, graderAlertAt: null })
    .returning({ id: exams.id });
  if (items.length) await db.insert(examQuestions).values(items.map((i) => ({ ...i, examId: copy.id })));
  await logActivity(user.id, "exam.duplicate", { type: "exam", id: copy.id }, { from: examId });
  return { ok: true, id: copy.id };
}

export async function deleteExam(examId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(examAttempts).where(eq(examAttempts.examId, examId));
  if (n > 0) {
    await db.update(exams).set({ status: "archived", updatedAt: new Date() }).where(eq(exams.id, examId));
    await logActivity(user.id, "exam.archive", { type: "exam", id: examId });
    return { ok: true, error: "Has attempts — archived instead of deleted." };
  }
  await db.delete(exams).where(eq(exams.id, examId));
  await logActivity(user.id, "exam.delete", { type: "exam", id: examId });
  return { ok: true };
}

/* ------------------------------------------------------------------ live exam slots */

const SlotInput = z.object({
  examId: z.uuid(),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  capacity: z.number().int().nullable(),
});

/** Mark the exam slotted (or not) after its slots change, and drop this isolate's cached paper. */
async function syncSlotted(examId: string) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(examSlots).where(eq(examSlots.examId, examId));
  await db.update(exams).set({ slotted: n > 0, updatedAt: new Date() }).where(eq(exams.id, examId));
  forgetPaper(examId);
  revalidatePath("/[lang]/exams/[slug]", "page");
}

/** Add a time slot (Dhaka times from datetime-local inputs) to a live exam. */
export async function addExamSlot(input: z.input<typeof SlotInput>): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (typeof input?.examId !== "string" || !(await canEditExam(user, input.examId))) return { error: NOT_YOURS };
  const parsed = SlotInput.safeParse(input);
  if (!parsed.success) return { error: "Fill in the start and end time." };
  const { examId, capacity } = parsed.data;
  const [exam] = await db.select({ mode: exams.mode, startsAt: exams.startsAt, endsAt: exams.endsAt }).from(exams).where(eq(exams.id, examId));
  if (!exam) return { error: "not found" };
  if (exam.mode !== "live") return { error: "Slots are for live exams." };
  const startsAt = new Date(`${parsed.data.startsAt}:00+06:00`);
  const endsAt = new Date(`${parsed.data.endsAt}:00+06:00`);
  const problem = slotProblem({ startsAt, endsAt, capacity }, exam);
  if (problem) return { error: problem };
  const [row] = await db.insert(examSlots).values({ examId, startsAt, endsAt, capacity }).returning({ id: examSlots.id });
  await syncSlotted(examId);
  await logActivity(user.id, "exam.slot_add", { type: "exam", id: examId }, { slot: row.id, startsAt: startsAt.toISOString(), capacity });
  return { ok: true };
}

/** Remove a slot nobody has booked; a booked slot keeps its students (change capacity instead). */
export async function deleteExamSlot(examId: string, slotId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (!z.uuid().safeParse(examId).success || !z.uuid().safeParse(slotId).success) return { error: "invalid" };
  const gone = await db
    .delete(examSlots)
    .where(and(eq(examSlots.id, slotId), eq(examSlots.examId, examId), eq(examSlots.booked, 0)))
    .returning({ id: examSlots.id });
  if (!gone.length) return { error: "Students have booked this slot, so it can't be removed." };
  await syncSlotted(examId);
  await logActivity(user.id, "exam.slot_delete", { type: "exam", id: examId }, { slot: slotId });
  return { ok: true };
}

/** Change a slot's seat limit (never below the seats already booked). */
export async function setSlotCapacity(examId: string, slotId: string, capacity: number | null): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (!z.uuid().safeParse(examId).success || !z.uuid().safeParse(slotId).success) return { error: "invalid" };
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100_000)) return { error: "Capacity must be 1–100000 or empty." };
  const done = await db
    .update(examSlots)
    .set({ capacity })
    .where(and(eq(examSlots.id, slotId), eq(examSlots.examId, examId), capacity === null ? undefined : sql`${examSlots.booked} <= ${capacity}`))
    .returning({ id: examSlots.id });
  if (!done.length) return { error: "More students have already booked than that capacity." };
  revalidatePath("/[lang]/exams/[slug]", "page");
  await logActivity(user.id, "exam.slot_capacity", { type: "exam", id: examId }, { slot: slotId, capacity });
  return { ok: true };
}

/* ------------------------------------------------------------------ competitions */

/** Turn a live exam into a competition (registration + merit list + certificates), or back. */
export async function setCompetition(examId: string, on: boolean, meritCount: number): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (!z.uuid().safeParse(examId).success) return { error: "invalid" };
  if (!Number.isInteger(meritCount) || meritCount < 1 || meritCount > 1000) return { error: "Merit list size must be 1–1000." };
  const [exam] = await db.select({ mode: exams.mode }).from(exams).where(eq(exams.id, examId));
  if (!exam) return { error: "not found" };
  if (exam.mode !== "live") return { error: "Competitions are live exams." };
  if (!on) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(competitionCertificates).where(eq(competitionCertificates.examId, examId));
    if (n > 0) return { error: "Certificates are already issued, so this stays a competition." };
  }
  // An institution quiz is a kind of competition: turning the competition off makes it public again.
  await db.update(exams).set({ competition: on, meritCount, updatedAt: new Date(), ...(on ? {} : { joinCode: null, institutionId: null }) }).where(eq(exams.id, examId));
  forgetPaper(examId);
  revalidatePath("/[lang]/exams/[slug]", "page");
  await logActivity(user.id, "exam.competition", { type: "exam", id: examId }, { on, meritCount });
  return { ok: true };
}

/**
 * Institution quiz: `on` gives the competition a new join code (also used to replace a code that got
 * out), `off` makes it public again. With a code it is unlisted and joining needs the code.
 */
export async function setInstitutionQuiz(examId: string, on: boolean): Promise<ActionState & { code?: string | null }> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (!z.uuid().safeParse(examId).success) return { error: "invalid" };
  const [exam] = await db.select({ mode: exams.mode, competition: exams.competition }).from(exams).where(eq(exams.id, examId));
  if (!exam) return { error: "not found" };
  if (on && (exam.mode !== "live" || !exam.competition)) return { error: "Turn the competition on first." };
  const code = await setJoinCode(examId, on);
  // A public quiz belongs to no institution.
  if (!on) await db.update(exams).set({ institutionId: null }).where(eq(exams.id, examId));
  revalidatePath("/[lang]/exams", "page");
  revalidatePath("/[lang]/exams/[slug]", "page");
  revalidatePath("/bn");
  revalidatePath("/en");
  // The code itself is not logged: the activity log is read by more people than the class.
  await logActivity(user.id, on ? "exam.institution_code" : "exam.institution_off", { type: "exam", id: examId });
  return { ok: true, code };
}

/** Rank the entrants and issue (or update after a regrade) their certificates. */
export async function issueCompetitionCertificates(examId: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (!z.uuid().safeParse(examId).success) return { error: "invalid" };
  const r = await issueCertificates(examId);
  if ("error" in r) return { error: r.error };
  revalidatePath("/[lang]/exams/[slug]", "page");
  revalidatePath("/[lang]/exams/[slug]/merit", "page");
  await logActivity(user.id, "exam.certificates_issue", { type: "exam", id: examId }, { issued: r.issued, merit: r.merit });
  return { ok: true };
}

/* ------------------------------------------------------------------ teacher review */

export async function reviewAnswer(answerId: string, score: number, note?: string, feedback?: string): Promise<ActionState> {
  const user = await actionUser("teacher");
  const [a] = await db.select().from(attemptAnswers).where(eq(attemptAnswers.id, answerId));
  if (!a) return { error: "not found" };
  const [at] = await db.select({ examId: examAttempts.examId }).from(examAttempts).where(eq(examAttempts.id, a.attemptId));
  if (!at || !(await canEditExam(user, at.examId))) return { error: NOT_YOURS };
  if (!Number.isFinite(score) || score < 0 || score > a.maxScore) return { error: `Score must be between 0 and ${a.maxScore}` };
  const rounded = Math.round(score * 2) / 2;
  await db.transaction(async (tx) => {
    await tx.insert(gradingReviews).values({ answerId, reviewerId: user.id, oldScore: a.score, newScore: rounded, note: note?.trim() || null });
    await tx
      .update(attemptAnswers)
      .set({ score: rounded, status: "graded", gradedBy: "teacher", ...(feedback?.trim() ? { feedback: feedback.trim().slice(0, 1000) } : {}) })
      .where(eq(attemptAnswers.id, answerId));
    await correctVerdict(tx, answerId, rounded);
  });
  await recomputeAttempt(a.attemptId);
  await logActivity(user.id, "grade.review", { type: "answer", id: answerId }, { from: a.score, to: rounded });
  return { ok: true };
}

/** Question picker search for the exam builder (active, top-level questions). */
export async function searchQuestionBank(q: string, subjectId?: string) {
  await actionUser("teacher");
  const { listQuestionsAdmin } = await import("@/lib/admin/queries");
  const { rows } = await listQuestionsAdmin({ q: q.trim() || undefined, subjectId: subjectId || undefined, status: "active", page: 1 });
  return rows.map((r) => ({ id: r.id, type: r.type, stem: r.stem.replace(/[#*_>`]/g, "").slice(0, 200), marks: r.totalMarks, subject: r.subject }));
}

/* ------------------------------------------------------------------ CSV import + bulk actions */

const ImportDefaults = z.object({
  levelId: z.uuid().nullable().optional(),
  subjectId: z.uuid().nullable().optional(),
  language: z.enum(["bn", "en"]),
  status: z.enum(["draft", "review", "active"]),
  verified: z.boolean().optional(),
});

async function csvLookup(): Promise<Lookup> {
  const lv = await curriculum();
  return { levels: lv.map((l) => ({ id: l.id, slug: l.slug, nameBn: l.nameBn, nameEn: l.nameEn, subjects: l.subjects.map((s) => ({ id: s.id, slug: s.slug, nameBn: s.nameBn, nameEn: s.nameEn, chapters: s.chapters.map((c) => ({ id: c.id, nameBn: c.nameBn, nameEn: c.nameEn })) })) })) };
}

export type ImportPreview = { error?: string; rows: { line: number; ok: boolean; error?: string; stem?: string; summary?: string }[]; created?: number };

type CsvResult = ReturnType<typeof rowsToQuestions>["results"][number];

/** Rows that copy a question already in the bank (or an earlier row of the same file) are turned into skipped rows. */
async function markDuplicateRows(results: CsvResult[]): Promise<CsvResult[]> {
  await fillMissingHashes();
  const hashes = await Promise.all(
    results.map((r) => (r.ok ? questionHash(String(r.payload.stem ?? ""), (r.payload.options ?? []).map((o) => String(o.text ?? ""))) : Promise.resolve(null))),
  );
  const wanted = [...new Set(hashes.filter((h): h is string => !!h))];
  const existing = new Set<string>();
  for (let i = 0; i < wanted.length; i += 500) {
    const found = await db.select({ h: questions.textHash }).from(questions).where(and(inArray(questions.textHash, wanted.slice(i, i + 500)), sql`${questions.parentId} is null`));
    for (const f of found) if (f.h) existing.add(f.h);
  }
  const seen = new Map<string, number>();
  return results.map((r, i) => {
    const h = hashes[i];
    if (!r.ok || !h) return r;
    if (existing.has(h)) return { ok: false as const, line: r.line, error: "Already in the question bank (exact duplicate) — skipped" };
    const first = seen.get(h);
    if (first !== undefined) return { ok: false as const, line: r.line, error: `Same as line ${first} — skipped` };
    seen.set(h, r.line);
    return r;
  });
}

/** Validates the CSV; with commit=true also saves the valid rows (invalid rows are skipped and reported). */
export async function importQuestions(csv: string, defaults: z.input<typeof ImportDefaults>, commit: boolean): Promise<ImportPreview> {
  const user = await actionUser("teacher");
  // CSV import is a platform tool (instructors write questions one by one, within their capacity).
  if (user.instructorOnly) return { error: NOT_YOURS, rows: [] };
  if (csv.length > 2_000_000) return { error: "File is too large (max 2 MB).", rows: [] };
  const d = ImportDefaults.safeParse(defaults);
  if (!d.success) return { error: "Invalid defaults", rows: [] };
  const { results: parsedRows, error } = rowsToQuestions(csv, await csvLookup(), d.data);
  const results = await markDuplicateRows(parsedRows);
  const rows = results.map((r) => (r.ok ? { line: r.line, ok: true, stem: String(r.payload.stem).slice(0, 140), summary: r.summary } : { line: r.line, ok: false, error: r.error }));
  if (error || !commit) return { error, rows };

  const valid = results.filter((r) => r.ok);
  if (!valid.length) return { error: "No valid rows to import.", rows };
  let created = 0;
  for (const r of valid) {
    if (!r.ok) continue;
    await persistQuestion(QuestionInput.parse(r.payload), user.id);
    created++;
  }
  await logActivity(user.id, "question.import", undefined, { created, skipped: results.length - created });
  revalidatePath("/[lang]/admin/questions", "page");
  return { rows, created };
}

/** Bulk status change / delete. Questions already used in exams are retired, never deleted. */
export async function bulkQuestions(ids: string[], op: "active" | "draft" | "review" | "rejected" | "retired" | "delete"): Promise<ActionState> {
  const user = await actionUser("teacher");
  let valid = ids.filter((i) => z.uuid().safeParse(i).success).slice(0, 200);
  // Instructors change their own questions only.
  if (user.instructorOnly && valid.length) {
    const own = await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, valid), eq(questions.createdBy, user.id)));
    if (own.length < valid.length) return { error: NOT_YOURS };
    valid = own.map((o) => o.id);
  }
  if (!valid.length) return { error: "Nothing selected" };
  if (op === "delete") {
    let retired = 0;
    for (const id of valid) {
      const r = await deleteQuestion(id);
      if (r?.error) retired++;
    }
    return { ok: true, error: retired ? `${retired} used in exams — retired instead of deleted.` : undefined };
  }
  if (op !== "active" && op !== "draft" && op !== "review" && op !== "rejected" && op !== "retired") return { error: "invalid" };
  if (op === "active" && !(await instructorsPublishQuestions(user))) op = "review";
  // Nothing the AI marks goes live without criteria that add up to its marks; the rest of the selection does.
  const lacking = op === "active" ? await lackingCriteria(valid) : new Set<string>();
  valid = valid.filter((id) => !lacking.has(id));
  const held = lacking.size ? `${lacking.size} left as they were: AI-marked questions need marking criteria that add up to their marks.` : undefined;
  if (!valid.length) return { error: held };
  // Parts follow their parent's status.
  await db.update(questions).set({ status: op, updatedAt: new Date() }).where(inArray(questions.id, valid));
  await db.update(questions).set({ status: op, updatedAt: new Date() }).where(inArray(questions.parentId, valid));
  await logActivity(user.id, "question.bulk_status", { type: "question", id: valid[0] }, { count: valid.length, status: op });
  revalidatePath("/[lang]/admin/questions", "page");
  return { ok: true, error: held };
}
