import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { after } from "next/server";

import { AiError, completeJson, configuredProviders } from "@/lib/ai";
import { forgetMarkers } from "@/lib/ai/markers";
import { askOwnModel, ownState } from "@/lib/ai/own";
import { isOwn, modelName } from "@/lib/ai/own-rules";
import { db } from "@/lib/db";
import { aiEvalItems, aiEvalRuns, aiEvalSamples, questions, rubrics } from "@/lib/db/schema";
import { bindings, env } from "@/lib/env";
import { parseGrader, type Judged } from "@/lib/grading/grade-v2";
import { getSettings } from "@/lib/settings";
import type { SettingValues } from "@/lib/settings/defs";

import { readOnce, type EvalJob, type EvalRequest } from "./engine";
import { EVAL_TOOLS, EVAL_VERSION, markingFixtures, markingJob, markOf, toolJobs, type EvalTool, type MarkingJob } from "./jobs";
import { baseline, isHoldout, markingShortfalls, numbersOf, REPEATS, subjectsPassed, type EvalItem, type EvalLimits } from "./metrics";

/*
 * The model test (Admin → Model test): runs on the question factory's queue, a few samples per message, so it goes
 * on after the page is closed. Caches of earlier verdicts are never used here. Only made-up samples and answers
 * without names are sent. Our own keys are used where there is one for the company, else the account the owner who
 * started it has connected (Account → My AI), so a model our members use can be tested too.
 */

/** Calls at once, and samples per queue message. */
const AT_ONCE = 6;
const PER_STEP = 12;

export const evalLimits = (s: SettingValues): EvalLimits => ({
  agree: s["eval.agree"] / 100,
  close: s["eval.close"] / 100,
  baseClose: s["eval.baseClose"] / 100,
  bias: s["eval.bias"] / 100,
  valid: s["eval.valid"] / 100,
  same: s["eval.same"] / 100,
  samples: s["eval.samples"],
  perSubject: s["eval.perSubject"],
  tool: s["eval.tool"] / 100,
});

type Origin = "fixture" | "teacher";

async function teacherJobs(): Promise<MarkingJob[]> {
  const rows = await db
    .select({ s: aiEvalSamples, r: rubrics, q: { language: questions.language, stem: questions.stem, parentId: questions.parentId } })
    .from(aiEvalSamples)
    .innerJoin(rubrics, eq(rubrics.id, aiEvalSamples.rubricId))
    .innerJoin(questions, eq(questions.id, aiEvalSamples.questionId))
    .where(and(eq(aiEvalSamples.active, true), isNotNull(aiEvalSamples.final)))
    .orderBy(asc(aiEvalSamples.createdAt));
  const parentIds = [...new Set(rows.map((r) => r.q.parentId).filter((x): x is string => !!x))];
  const parents = parentIds.length ? await db.select({ id: questions.id, stem: questions.stem }).from(questions).where(inArray(questions.id, parentIds)) : [];
  return rows.map(({ s, r, q }) =>
    markingJob(
      s.id,
      s.subject,
      { language: q.language, stem: q.stem, parentStem: parents.find((p) => p.id === q.parentId)?.stem, modelAnswer: r.modelAnswer, keyPoints: r.keyPoints, acceptedAlternatives: r.acceptedAlternatives, criteria: r.criteria, answer: s.answer },
      s.final!,
    ),
  );
}

async function jobsOf(tool: EvalTool, origin: Origin): Promise<EvalJob<unknown>[]> {
  if (tool !== "marking") return origin === "fixture" ? toolJobs(tool) : [];
  return (origin === "fixture" ? markingFixtures() : await teacherJobs()) as EvalJob<unknown>[];
}

const repeatsOf = (tool: string) => (tool === "marking" ? REPEATS : 1);

async function enqueue(runId: string) {
  const queue = bindings().QGEN_QUEUE;
  if (queue) await queue.send({ evalRunId: runId });
  else
    after(async () => {
      for (let i = 0; i < 100; i++) if ((await stepRun(runId, false).catch(() => "done")) !== "more") return;
    });
}

export async function startRun(input: { provider: string; model: string; tool: EvalTool; origin: Origin }, userId: string | null): Promise<{ id: string } | { error: string }> {
  // A moving name may be another model tomorrow: its result would mean nothing.
  if (/latest/i.test(input.model)) return { error: "Give a fixed model name, not one ending in “latest”." };
  if (!configuredProviders().includes(input.provider)) {
    const mine = userId && isOwn(input.provider) ? (await ownState(userId)).list.find((c) => c.provider === input.provider && c.status === "active") : undefined;
    if (!mine) return { error: `The site has no key for ${input.provider}. Connect your own account under Account → My AI first.` };
    if (!modelName(mine.provider, input.model)) return { error: "Write the model's exact name, as the company does." };
  }
  const jobs = await jobsOf(input.tool, input.origin);
  if (!jobs.length) return { error: "There are no samples for this test yet." };
  const [run] = await db
    .insert(aiEvalRuns)
    .values({ ...input, promptVersion: EVAL_VERSION[input.tool], total: jobs.length * repeatsOf(input.tool), createdBy: userId })
    .returning({ id: aiEvalRuns.id });
  await enqueue(run.id);
  return { id: run.id };
}

export async function stopRun(id: string): Promise<void> {
  await db.update(aiEvalRuns).set({ status: "stopped", finishedAt: new Date() }).where(and(eq(aiEvalRuns.id, id), eq(aiEvalRuns.status, "running")));
}

const ask = (run: typeof aiEvalRuns.$inferSelect, r: EvalRequest) => {
  if (configuredProviders().includes(run.provider)) return completeJson({ ...r, model: run.model, feature: "eval" }, [run.provider]);
  if (!run.createdBy || !isOwn(run.provider)) throw new AiError("no key", false);
  return askOwnModel(run.createdBy, run.provider, run.model, { ...r, feature: "eval" });
};

/** The next few samples of a run. "more" = there are some left (and, on the queue, already asked for). */
export async function stepRun(id: string, queued = true): Promise<"more" | "done"> {
  const [run] = await db.select().from(aiEvalRuns).where(eq(aiEvalRuns.id, id));
  if (!run || run.status !== "running") return "done";
  const tool = run.tool as EvalTool;
  const jobs = await jobsOf(tool, run.origin);
  const have = new Set((await db.select({ s: aiEvalItems.sample, r: aiEvalItems.repeat }).from(aiEvalItems).where(eq(aiEvalItems.runId, id))).map((x) => `${x.s}#${x.r}`));
  const left = jobs.flatMap((job) => Array.from({ length: repeatsOf(tool) }, (_, repeat) => ({ job, repeat }))).filter((x) => !have.has(`${x.job.key}#${x.repeat}`));
  let limited = false;
  const todo = left.slice(0, PER_STEP);
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let x = todo.shift(); x && !limited; x = todo.shift()) {
        const { job, repeat } = x;
        try {
          const o = await readOnce(job, (r) => ask(run, r));
          const marking = tool === "marking" ? (job as unknown as MarkingJob) : null;
          const mark = marking && o.value ? markOf(marking, o.value as Judged) : null;
          await db
            .insert(aiEvalItems)
            .values({
              runId: id,
              sample: job.key,
              repeat,
              subject: job.subject,
              valid: o.valid,
              firstTry: o.firstTry,
              problems: o.problems,
              expected: marking?.expected ?? null,
              expectedScore: marking?.expectedScore ?? null,
              verdicts: mark?.verdicts ?? null,
              score: mark?.score ?? null,
              output: marking ? null : o.text.slice(0, 6000),
              inputTokens: o.inputTokens,
              outputTokens: o.outputTokens,
              latencyMs: o.latencyMs,
            })
            .onConflictDoNothing();
        } catch (err) {
          // Busy or over a limit: not the model's fault, ask again later. A refused request (wrong name, no access) ends the run.
          if (err instanceof AiError && err.retryable) limited = true;
          else {
            console.warn(`[eval] ${run.provider}/${run.model}: ${err instanceof Error ? err.message.slice(0, 200) : err}`);
            await stopRun(id);
            limited = true;
          }
        }
      }
    }),
  );
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(aiEvalItems).where(eq(aiEvalItems.runId, id));
  await db.update(aiEvalRuns).set({ done: n }).where(eq(aiEvalRuns.id, id));
  if (n >= jobs.length * repeatsOf(tool)) {
    await finish(id);
    return "done";
  }
  const [now] = await db.select({ status: aiEvalRuns.status }).from(aiEvalRuns).where(eq(aiEvalRuns.id, id));
  if (now?.status !== "running") return "done";
  if (queued) await bindings().QGEN_QUEUE?.send({ evalRunId: id }, limited ? { delaySeconds: 60 } : undefined);
  else if (limited) await new Promise((r) => setTimeout(r, 5000));
  return "more";
}

const asItem = (r: typeof aiEvalItems.$inferSelect): EvalItem => r;

async function finish(id: string) {
  const [run] = await db.select().from(aiEvalRuns).where(eq(aiEvalRuns.id, id));
  const items = (await db.select().from(aiEvalItems).where(eq(aiEvalItems.runId, id))).map(asItem);
  const limits = evalLimits(await getSettings());
  const own = parseGrader(env("GRADING_MODEL"));
  let base: Map<string, number> | undefined;
  if (run.tool === "marking" && own && own.name !== `${run.provider}/${run.model}`) {
    const [b] = await db
      .select({ id: aiEvalRuns.id })
      .from(aiEvalRuns)
      .where(and(eq(aiEvalRuns.provider, own.provider), eq(aiEvalRuns.model, own.model), eq(aiEvalRuns.tool, "marking"), eq(aiEvalRuns.origin, run.origin), eq(aiEvalRuns.promptVersion, run.promptVersion), eq(aiEvalRuns.status, "done")))
      .orderBy(desc(aiEvalRuns.createdAt))
      .limit(1);
    if (b) base = baseline((await db.select().from(aiEvalItems).where(eq(aiEvalItems.runId, b.id))).map(asItem));
  }
  const numbers = numbersOf(items, base);
  const bySubject = Object.fromEntries([...Map.groupBy(items, (i) => i.subject)].map(([s, list]) => [s, numbersOf(list, base)]));
  const subjects = run.tool === "marking" && run.origin === "teacher" ? subjectsPassed(numbers, bySubject, limits) : [];
  await db
    .update(aiEvalRuns)
    .set({
      status: "done",
      finishedAt: new Date(),
      numbers,
      bySubject,
      holdout: numbersOf(items.filter((i) => isHoldout(i.sample)), base),
      passed: run.tool === "marking" ? markingShortfalls(numbers, limits, run.origin === "fixture" ? 0 : undefined).length === 0 : numbers.valid >= limits.tool,
      passedSubjects: subjects,
    })
    .where(and(eq(aiEvalRuns.id, id), eq(aiEvalRuns.status, "running")));
  forgetMarkers();
}

/** Runs whose queue message was lost start moving again (the 3-hourly maintenance). */
export async function resumeRuns(): Promise<number> {
  const rows = await db.select({ id: aiEvalRuns.id }).from(aiEvalRuns).where(eq(aiEvalRuns.status, "running")).limit(20);
  for (const r of rows) await enqueue(r.id);
  return rows.length;
}

/** The latest finished test of each model on a tool, current prompt only. */
export async function latestRuns() {
  return db
    .selectDistinctOn([aiEvalRuns.provider, aiEvalRuns.model, aiEvalRuns.tool, aiEvalRuns.origin])
    .from(aiEvalRuns)
    .where(and(eq(aiEvalRuns.status, "done"), inArray(aiEvalRuns.promptVersion, Object.values(EVAL_VERSION))))
    .orderBy(aiEvalRuns.provider, aiEvalRuns.model, aiEvalRuns.tool, aiEvalRuns.origin, desc(aiEvalRuns.createdAt));
}

export async function runDetail(id: string) {
  const [run] = await db.select().from(aiEvalRuns).where(eq(aiEvalRuns.id, id));
  if (!run) return null;
  const items = await db.select().from(aiEvalItems).where(eq(aiEvalItems.runId, id)).orderBy(asc(aiEvalItems.sample), asc(aiEvalItems.repeat));
  return { run, items };
}

export const recentRuns = (limit = 30) => db.select().from(aiEvalRuns).orderBy(desc(aiEvalRuns.createdAt)).limit(limit);

/** Samples there are: made-up ones per tool, and real answers two teachers agree on. */
export async function evalCounts(): Promise<{ fixtures: Record<EvalTool, number>; final: number }> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(aiEvalSamples).where(and(eq(aiEvalSamples.active, true), isNotNull(aiEvalSamples.final)));
  return { fixtures: Object.fromEntries(EVAL_TOOLS.map((t) => [t, t === "marking" ? markingFixtures().length : toolJobs(t).length])) as Record<EvalTool, number>, final: n };
}
