import "server-only";

import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { after } from "next/server";

import { AiBudgetError, completeJson, configuredProviders, type AiResponse } from "@/lib/ai";
import { queueWait } from "@/lib/ai/limits";
import { db } from "@/lib/db";
import { chapters, levels, qgenJobs, questionAiMeta, questionOptions, questionRevisions, questions, questionSources, subjects, users } from "@/lib/db/schema";
import { findDuplicates } from "@/lib/exam/bank";
import { sameQuestions } from "@/lib/meaning/questions";
import { bindings } from "@/lib/env";
import { subtreeIds } from "@/lib/syllabus";

import { checkDraft, difficultyPlan, judge, needsVerify, parseDrafts, parseVerdicts, type Draft, type Mix, type QgenType, type Verdict } from "./checks";
import { estimateCost, generationPrompt, QGEN_PROMPT_VERSION, verificationPrompt } from "./prompt";

/*
 * AI question factory (docs/QUESTION_BANK.md, P3). An editor asks for N questions on a syllabus node; the job runs
 * on the qgen queue in batches of BATCH (in development: after the response). Per batch:
 *   generate (JSON) → rule checks → arithmetic recompute → duplicate check → a second model solves the questions
 *   (always for medium/hard/computed, sampled for easy) → saved as ai_checked (agreement) or review.
 * Nothing is published here: making a question active is a person's job. Only syllabus names and question text are
 * sent to the providers — no personal data.
 */

export const BATCH = 5;
export const MAX_JOB = 1000;
/** A job stops asking once it has asked for this many times its count (too many drafts dropped). */
const ASK_LIMIT = 2;

export type QgenRequest = {
  subjectId: string;
  chapterId: string | null;
  types: QgenType[];
  count: number;
  mix: Mix;
  language: "bn" | "en";
  instructions: string | null;
};

export const qgenConfigured = () => configuredProviders().length > 0;

async function enqueue(jobId: string) {
  const queue = bindings().QGEN_QUEUE;
  if (queue) await queue.send({ jobId });
  else after(() => runLocally(jobId));
}

/** Development has no queue: run the batches one after another in the background. */
async function runLocally(jobId: string) {
  for (let i = 0; i < 40; i++) {
    const r = await processQgenJob(jobId, false).catch((e) => {
      console.warn(`[qgen] ${jobId}: ${e}`);
      return "failed" as const;
    });
    if (r !== "more") return;
  }
}

export async function requestGeneration(input: QgenRequest, userId: string): Promise<{ jobId: string } | { error: "not_configured" | "not_found" }> {
  if (!qgenConfigured()) return { error: "not_configured" };
  const [subject] = await db.select({ id: subjects.id, levelId: subjects.levelId }).from(subjects).where(eq(subjects.id, input.subjectId));
  if (!subject) return { error: "not_found" };
  if (input.chapterId) {
    const [node] = await db.select({ id: chapters.id }).from(chapters).where(and(eq(chapters.id, input.chapterId), eq(chapters.subjectId, subject.id)));
    if (!node) return { error: "not_found" };
  }
  const [job] = await db
    .insert(qgenJobs)
    .values({
      levelId: subject.levelId,
      subjectId: subject.id,
      chapterId: input.chapterId,
      types: input.types,
      count: Math.min(MAX_JOB, input.count),
      mix: input.mix,
      language: input.language,
      instructions: input.instructions,
      promptVersion: QGEN_PROMPT_VERSION,
      requestedBy: userId,
    })
    .returning({ id: qgenJobs.id });
  await enqueue(job.id);
  return { jobId: job.id };
}

/** Stop a queued or running job (the batch in flight finishes; nothing after it runs). */
export async function stopJob(id: string): Promise<boolean> {
  const r = await db
    .update(qgenJobs)
    .set({ status: "stopped", finishedAt: new Date() })
    .where(and(eq(qgenJobs.id, id), inArray(qgenJobs.status, ["queued", "running"])))
    .returning({ id: qgenJobs.id });
  return r.length > 0;
}

/** Carry on with a stopped or failed job (budget used up, provider down, stopped by hand). */
export async function resumeJob(id: string): Promise<boolean> {
  const r = await db
    .update(qgenJobs)
    .set({ status: "queued", error: null, finishedAt: null })
    .where(and(eq(qgenJobs.id, id), inArray(qgenJobs.status, ["stopped", "failed"]), sql`${qgenJobs.made} < ${qgenJobs.count}`))
    .returning({ id: qgenJobs.id });
  if (r.length) await enqueue(id);
  return r.length > 0;
}

/** The job's syllabus as text for the prompt, plus existing questions there (so the model doesn't repeat them). */
async function context(job: typeof qgenJobs.$inferSelect) {
  const [subject] = await db.select({ nameBn: subjects.nameBn, nameEn: subjects.nameEn, levelBn: levels.nameBn, levelEn: levels.nameEn }).from(subjects).innerJoin(levels, eq(levels.id, subjects.levelId)).where(eq(subjects.id, job.subjectId));
  let node: string | null = null;
  let nodeIds: string[] = [];
  if (job.chapterId) {
    const [n] = await db.select({ path: chapters.path }).from(chapters).where(eq(chapters.id, job.chapterId));
    const chain = (n?.path ?? "").split("/").filter(Boolean);
    const ids = chain.length ? chain : [job.chapterId];
    const rows = await db.select({ id: chapters.id, nameBn: chapters.nameBn, nameEn: chapters.nameEn }).from(chapters).where(inArray(chapters.id, ids));
    node = ids.map((id) => rows.find((r) => r.id === id)).filter(Boolean).map((r) => (job.language === "en" && r!.nameEn ? r!.nameEn : r!.nameBn)).join(" › ");
    nodeIds = await subtreeIds([job.chapterId]);
  }
  const avoid = await db
    .select({ stem: questions.stem })
    .from(questions)
    .where(and(eq(questions.subjectId, job.subjectId), isNull(questions.parentId), nodeIds.length ? inArray(questions.chapterId, nodeIds) : undefined, sql`${questions.status} <> 'rejected'`))
    .orderBy(desc(questions.createdAt))
    .limit(25);
  const en = job.language === "en";
  return {
    level: (en ? subject?.levelEn : subject?.levelBn) ?? "",
    subject: (en ? subject?.nameEn : subject?.nameBn) ?? "",
    node,
    avoid: avoid.map((a) => a.stem.replace(/\s+/g, " ").slice(0, 160)),
  };
}

const usage = (r: AiResponse) => ({
  calls: r.attempts.length,
  input: r.attempts.reduce((s, a) => s + (a.inputTokens ?? 0), 0),
  output: r.attempts.reduce((s, a) => s + (a.outputTokens ?? 0), 0),
  cost: r.attempts.reduce((s, a) => s + estimateCost(a.model, a.inputTokens, a.outputTokens), 0),
});

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
  } catch {
    return null;
  }
}

type Kept = { d: Draft; hash: string | null; flags: string[]; passed: string[]; near: boolean };

/**
 * One batch of a job (queue consumer or the dev loop). Returns "more" when another batch should follow.
 * Expected failures (budget, providers) are recorded on the job; it throws only when the database is down.
 */
export async function processQgenJob(jobId: string, queueNext = true): Promise<"more" | "done" | "stopped" | "failed" | "skipped"> {
  const [job] = await db
    .update(qgenJobs)
    .set({ status: "running", startedAt: sql`coalesce(${qgenJobs.startedAt}, now())` })
    .where(and(eq(qgenJobs.id, jobId), inArray(qgenJobs.status, ["queued", "running"])))
    .returning();
  if (!job) return "skipped";
  const finish = async (status: "done" | "failed" | "stopped", error: string | null = null) => {
    await db.update(qgenJobs).set({ status, error, finishedAt: new Date() }).where(eq(qgenJobs.id, jobId));
    return status;
  };
  const remaining = job.count - job.made;
  if (remaining <= 0) return finish("done");
  if (job.asked >= job.count * ASK_LIMIT) return finish("done", `Stopped after ${job.asked} drafts: too many were dropped by the checks.`);

  const n = Math.min(BATCH, remaining);
  const plan = difficultyPlan(job.count, job.mix).slice(job.made, job.made + n);
  const types = job.types as QgenType[];
  const language = job.language === "en" ? "en" : "bn";
  const ctx = await context(job);

  const tally = { calls: 0, input: 0, output: 0, cost: 0 };
  const add = (u: ReturnType<typeof usage>) => {
    tally.calls += u.calls;
    tally.input += u.input;
    tally.output += u.output;
    tally.cost += u.cost;
  };

  // 1. Generate.
  let gen: AiResponse;
  try {
    const p = generationPrompt({ ...ctx, language, types, difficulties: plan, instructions: job.instructions });
    gen = await completeJson({ system: p.system, user: p.user, maxOutputTokens: 6000, temperature: 0.7, feature: "qgen" });
  } catch (err) {
    if (err instanceof AiBudgetError) return finish("stopped", "The AI limit you set is reached (Settings → AI budget). Raise it or set it to 0, then resume.");
    // Google's minute is full: people come first, this waits in its queue.
    const wait = queueWait(err, job.startedAt);
    const queue = bindings().QGEN_QUEUE;
    if (wait && queueNext && queue) {
      await queue.send({ jobId }, { delaySeconds: wait });
      return "skipped";
    }
    return finish("failed", `Generation failed: ${err instanceof Error ? err.message.slice(0, 300) : String(err)}`);
  }
  add(usage(gen));
  const drafts = parseDrafts(parseJson(gen.text)).slice(0, n);
  // Planned difficulty wins over the model's label when it ignored the order.
  drafts.forEach((d, i) => (d.difficulty = plan[i] ?? d.difficulty));

  // 2. Rule checks, recompute, duplicates (against the bank and within the batch).
  const reasons: Record<string, number> = { ...job.dropReasons };
  const drop = (r: string) => (reasons[r] = (reasons[r] ?? 0) + 1);
  if (drafts.length < n) for (let i = drafts.length; i < n; i++) drop("unreadable_reply");
  const kept: Kept[] = [];
  let duplicates = 0;
  const seen = new Set<string>();
  for (const d of drafts) {
    if (!types.includes(d.type)) {
      drop("wrong_type");
      continue;
    }
    const c = checkDraft(d, language);
    if (c.problems.length) {
      c.problems.forEach(drop);
      continue;
    }
    const dup = await findDuplicates({ stem: d.stem, options: d.options, subjectId: job.subjectId });
    if (dup.exact.length || (dup.hash && seen.has(dup.hash))) {
      duplicates++;
      continue;
    }
    if (dup.hash) seen.add(dup.hash);
    // Other words, the same question (lib/meaning): a person looks at it, nothing is thrown away.
    if (!dup.near.length) dup.near.push(...(await sameQuestions({ stem: d.stem, options: d.options, right: d.options[d.correct] ? [d.options[d.correct]!] : [], subjectId: job.subjectId }).catch(() => [])));
    kept.push({ d, hash: dup.hash, flags: dup.near.length ? [...c.flags, `similar_to:${dup.near[0].id}`] : c.flags, passed: c.passed, near: dup.near.length > 0 });
  }

  // 3. Independent verification by a second model (another provider when one is configured).
  const toVerify = kept.map((k, i) => ({ n: i + 1, k })).filter(({ k }) => needsVerify(k.d, k.flags));
  let answers: ReturnType<typeof parseVerdicts> = [];
  let verifier: { provider: string; model: string } | null = null;
  let verifyFailed: string | null = null;
  if (toVerify.length) {
    const others = configuredProviders().filter((p) => p !== gen.provider);
    try {
      const p = verificationPrompt(toVerify.map(({ n, k }) => ({ n, d: k.d })), ctx.subject, language);
      const v = await completeJson({ system: p.system, user: p.user, maxOutputTokens: 1500, temperature: 0, feature: "qgen" }, others.length ? others : undefined);
      add(usage(v));
      answers = parseVerdicts(parseJson(v.text));
      verifier = { provider: v.provider, model: v.model };
    } catch (err) {
      // No verdict: the questions still go to a person (status review), never to ai_checked.
      verifyFailed = err instanceof AiBudgetError ? "budget" : "error";
    }
  }

  // 4. Save. Each question carries its source (AI) and how it was made and checked.
  let aiChecked = 0;
  let toReview = 0;
  const perQuestionCost = kept.length ? tally.cost / kept.length : 0;
  // Saved even if someone pressed Stop meanwhile: the drafts are paid for.
  await db.transaction(async (tx) => {
    for (const [i, k] of kept.entries()) {
      const verified = toVerify.some((t) => t.n === i + 1);
      const j = verified && verifyFailed ? { verdict: "none" as Verdict, confidence: null, notes: `Verification ${verifyFailed === "budget" ? "skipped: AI budget used up" : "failed"}.` } : judge(k.d, answers.find((a) => a.n === i + 1), verified);
      const ok = (j.verdict === "agree" || j.verdict === "skipped") && !k.near && k.flags.length === 0;
      if (ok) aiChecked++;
      else toReview++;
      const [q] = await tx
        .insert(questions)
        .values({
          levelId: job.levelId,
          subjectId: job.subjectId,
          chapterId: job.chapterId,
          topic: k.d.topic || null,
          type: k.d.type,
          evaluation: "rule",
          language,
          stem: k.d.stem,
          marks: 1,
          difficulty: k.d.difficulty,
          explanation: k.d.explanation,
          status: ok ? "ai_checked" : "review",
          textHash: k.hash ?? "",
          createdBy: job.requestedBy,
        })
        .returning({ id: questions.id });
      await tx.insert(questionOptions).values(k.d.options.map((text, sort) => ({ questionId: q.id, text, isCorrect: sort === k.d.correct, sort })));
      await tx.insert(questionSources).values({ questionId: q.id, kind: "ai", authority: gen.provider, exam: gen.model, note: `AI factory job ${jobId} (${QGEN_PROMPT_VERSION})`, createdBy: job.requestedBy });
      await tx.insert(questionAiMeta).values({
        questionId: q.id,
        jobId,
        provider: gen.provider,
        model: gen.model,
        promptVersion: QGEN_PROMPT_VERSION,
        verdict: j.verdict,
        verifierProvider: verified ? (verifier?.provider ?? null) : null,
        verifierModel: verified ? (verifier?.model ?? null) : null,
        confidence: j.confidence,
        notes: [j.notes, ...k.flags.map((f) => (f.startsWith("similar_to:") ? `Similar to question ${f.slice(11)}.` : f === "calc_unreadable" ? "The answer could not be recomputed." : f))].filter(Boolean).join(" ") || null,
        checks: k.passed,
        costUsd: perQuestionCost,
      });
    }
    await tx
      .update(qgenJobs)
      .set({
        asked: sql`${qgenJobs.asked} + ${n}`,
        made: sql`${qgenJobs.made} + ${kept.length}`,
        aiChecked: sql`${qgenJobs.aiChecked} + ${aiChecked}`,
        toReview: sql`${qgenJobs.toReview} + ${toReview}`,
        dropped: sql`${qgenJobs.dropped} + ${n - kept.length - duplicates}`,
        duplicates: sql`${qgenJobs.duplicates} + ${duplicates}`,
        calls: sql`${qgenJobs.calls} + ${tally.calls}`,
        inputTokens: sql`${qgenJobs.inputTokens} + ${tally.input}`,
        outputTokens: sql`${qgenJobs.outputTokens} + ${tally.output}`,
        costUsd: sql`${qgenJobs.costUsd} + ${tally.cost}`,
        dropReasons: reasons,
      })
      .where(eq(qgenJobs.id, jobId));
  });

  const [after_] = await db.select({ made: qgenJobs.made, asked: qgenJobs.asked, count: qgenJobs.count, status: qgenJobs.status }).from(qgenJobs).where(eq(qgenJobs.id, jobId));
  if (!after_ || after_.status !== "running") return "stopped";
  if (after_.made >= after_.count) return finish("done");
  if (after_.asked >= after_.count * ASK_LIMIT) return finish("done", `Stopped after ${after_.asked} drafts: too many were dropped by the checks.`);
  if (verifyFailed === "budget") return finish("stopped", "The AI limit you set is reached (Settings → AI budget). Raise it or set it to 0, then resume.");
  if (queueNext) await enqueue(jobId);
  return "more";
}

/* ---------------------------------------------------------------- admin reads */

export async function listJobs(limit = 30) {
  return db
    .select({
      job: qgenJobs,
      subject: subjects.nameEn,
      subjectBn: subjects.nameBn,
      level: levels.nameEn,
      node: chapters.nameBn,
      by: users.name,
    })
    .from(qgenJobs)
    .innerJoin(subjects, eq(subjects.id, qgenJobs.subjectId))
    .leftJoin(levels, eq(levels.id, qgenJobs.levelId))
    .leftJoin(chapters, eq(chapters.id, qgenJobs.chapterId))
    .leftJoin(users, eq(users.id, qgenJobs.requestedBy))
    .orderBy(desc(qgenJobs.createdAt))
    .limit(limit);
}

/**
 * The pilot report: what the factory's questions became. accepted = published (active) by a person;
 * rejected = turned down in review; edited = changed by a person after the factory saved it.
 */
export async function pilotReport() {
  const [totals] = await db
    .select({
      jobs: count(),
      asked: sql<number>`coalesce(sum(${qgenJobs.asked}), 0)::int`,
      made: sql<number>`coalesce(sum(${qgenJobs.made}), 0)::int`,
      dropped: sql<number>`coalesce(sum(${qgenJobs.dropped}), 0)::int`,
      duplicates: sql<number>`coalesce(sum(${qgenJobs.duplicates}), 0)::int`,
      calls: sql<number>`coalesce(sum(${qgenJobs.calls}), 0)::int`,
      cost: sql<number>`coalesce(sum(${qgenJobs.costUsd}), 0)::float`,
    })
    .from(qgenJobs);
  const rows = await db
    .select({
      status: questions.status,
      verdict: questionAiMeta.verdict,
      n: count(),
      edited: sql<number>`count(*) filter (where exists (select 1 from ${questionRevisions} r where r.question_id = ${questions.id}))::int`,
    })
    .from(questionAiMeta)
    .innerJoin(questions, eq(questions.id, questionAiMeta.questionId))
    .groupBy(questions.status, questionAiMeta.verdict);
  const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((s, r) => s + r.n, 0);
  const saved = sum(() => true);
  const accepted = sum((r) => r.status === "active");
  const rejected = sum((r) => r.status === "rejected");
  const edited = rows.reduce((s, r) => s + r.edited, 0);
  const verdicts = Object.fromEntries(["agree", "unsure", "disagree", "skipped", "none"].map((v) => [v, sum((r) => r.verdict === v)]));
  return {
    ...totals,
    saved,
    accepted,
    rejected,
    waiting: saved - accepted - rejected,
    edited,
    verdicts,
    costPerAccepted: accepted ? totals.cost / accepted : null,
    costPerSaved: saved ? totals.cost / saved : null,
  };
}

/** The factory's notes on a question (edit page and, later, the review queue). */
export async function aiMetaOf(questionId: string) {
  const [m] = await db.select().from(questionAiMeta).where(eq(questionAiMeta.questionId, questionId));
  return m ?? null;
}
