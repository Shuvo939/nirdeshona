import "server-only";

import { createHash } from "node:crypto";

import { and, asc, desc, eq, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";

import { completeJson } from "@/lib/ai";
import { batchReady, collectBatch, openBatches, sendBatch, type BatchAsk } from "@/lib/ai/batch";
import { db } from "@/lib/db";
import { totalRows } from "@/lib/db/paged";
import { aiBatches, answerKeys, gradingJobs, levels, questionExplanations, questionOptions, questions, subjects } from "@/lib/db/schema";
import { setting } from "@/lib/settings";

import { saveRevision } from "./bank";
import { basisOf, EXPLAIN_TOGETHER, EXPLAIN_TYPES, EXPLAIN_VERSION, explainable, explainAsk, readExplanation, readSolved, rightText, SOLVE_SHAPE, solveAsk, WRITE_SHAPE, type Explained } from "./explain-rules";

/*
 * Explanations for questions that have none (docs/QUESTION_BANK.md). Solved blind, then written, then read by a
 * teacher: only an approved one goes into the question, where the usual rules show it (after the result, never
 * during an exam). Work of the 3-hourly cron: in a batch at half the price where the provider takes them, else a
 * few by ordinary calls, and not while answers wait to be marked. How far it goes is a setting; 0 stops it.
 */

type Row = typeof questionExplanations.$inferSelect;
type Step = "solve" | "write";
const KIND = { solve: "explain:solve", write: "explain:write" } as const;
const TASK = { solve: "explain-solve", write: "explain" } as const;
/** In one batch, and by ordinary calls in one run. */
const PER_BATCH = 200;
const PER_RUN = 8;
const TRIES = 3;
/** After a batch was refused (no billing, say) the next days go without. */
const REST_DAYS = 3;

const E = questionExplanations;
const hashed = (q: Explained) => createHash("sha256").update(basisOf(q)).digest("base64url").slice(0, 22);
const stamp = () => ({ updatedAt: new Date() });

/** The questions as they are now, with their keys. */
async function load(ids: string[]): Promise<Map<string, Explained>> {
  if (!ids.length) return new Map();
  const [qs, opts, keys] = await Promise.all([
    db.select({ id: questions.id, type: questions.type, language: questions.language, stem: questions.stem }).from(questions).where(inArray(questions.id, ids)),
    db.select({ q: questionOptions.questionId, text: questionOptions.text, right: questionOptions.isCorrect }).from(questionOptions).where(inArray(questionOptions.questionId, ids)).orderBy(asc(questionOptions.sort), asc(questionOptions.id)),
    db.select({ q: answerKeys.questionId, accepted: answerKeys.accepted, number: answerKeys.numericValue, tolerance: answerKeys.tolerance }).from(answerKeys).where(inArray(answerKeys.questionId, ids)),
  ]);
  return new Map(
    qs.map((q) => {
      const k = keys.find((x) => x.q === q.id);
      return [q.id, { ...q, options: opts.filter((o) => o.q === q.id).map(({ text, right }) => ({ text, right })), accepted: k?.accepted ?? [], number: k?.number ?? null, tolerance: Number(k?.tolerance ?? 0) }];
    }),
  );
}

/** Questions that could have one: active, whole, marked by rules, without any explanation yet. */
const wanted = and(
  eq(questions.status, "active"),
  isNull(questions.parentId),
  inArray(questions.type, [...EXPLAIN_TYPES]),
  isNull(questions.display),
  sql`coalesce(btrim(${questions.explanation}), '') = ''`,
  sql`${questions.stem} not like '%[[%' and ${questions.stem} not like '%![%'`,
  sql`not exists (select 1 from ${questionOptions} o where o.question_id = ${questions.id} and (o.explanation is not null or o.text like '%![%'))`,
);

/** Take up new questions while fewer than the setting were tried. */
async function takeUp(target: number): Promise<void> {
  const [have] = await db.select({ n: sql<number>`count(*)::int` }).from(E);
  const room = Math.min(PER_BATCH, target - (have?.n ?? 0));
  if (room <= 0) return;
  // The most answered first: that is where an explanation is missed most.
  const ids = await db
    .select({ id: questions.id })
    .from(questions)
    .where(and(wanted, sql`not exists (select 1 from ${E} e where e.question_id = ${questions.id})`))
    .orderBy(sql`(select count(*) from attempt_answers a where a.question_id = ${questions.id}) desc`, questions.createdAt)
    .limit(room);
  const qs = [...(await load(ids.map((x) => x.id))).values()].filter(explainable);
  if (qs.length) await db.insert(E).values(qs.map((q) => ({ questionId: q.id, basis: hashed(q), version: EXPLAIN_VERSION }))).onConflictDoNothing();
}

/** An edited question is begun anew; one that got an explanation from a person, or went out of use, is left. */
async function keepInStep(): Promise<void> {
  const open = inArray(E.state, ["solve", "write", "draft", "key", "failed"]);
  await db.delete(E).where(and(open, sql`not exists (select 1 from ${questions} where ${questions.id} = ${E.questionId} and ${questions.status} = 'active' and coalesce(btrim(${questions.explanation}), '') = '')`));
  const changed = await db.select({ id: E.questionId, basis: E.basis }).from(E).innerJoin(questions, eq(questions.id, E.questionId)).where(and(open, sql`${questions.updatedAt} > ${E.createdAt}`)).limit(500);
  const now = await load(changed.map((c) => c.id));
  for (const c of changed) {
    const q = now.get(c.id);
    if (!q || hashed(q) === c.basis) continue;
    await db.update(E).set({ state: "solve", sentAt: null, tries: 0, text: null, solved: null, sure: null, note: null, basis: hashed(q), version: EXPLAIN_VERSION, createdAt: new Date(), ...stamp() }).where(eq(E.questionId, c.id));
  }
}

/** What came back for one question, put into effect. Anything that changed meanwhile is left alone. */
async function settle(step: Step, q: Explained, text: string | null, n: number, model: string, tries: number): Promise<void> {
  const mine = and(eq(E.questionId, q.id), eq(E.state, step), eq(E.basis, hashed(q)));
  const again = (note: string) => db.update(E).set({ sentAt: null, note, state: tries >= TRIES ? "failed" : step, ...stamp() }).where(mine);
  if (step === "solve") {
    const s = readSolved(text, n, q);
    if (!s) return void (await again("No readable answer"));
    await db.update(E).set({ state: s.agrees ? "write" : "key", sentAt: null, tries: 0, solved: s.said.slice(0, 300), sure: s.sure, note: s.problem || null, model, ...stamp() }).where(mine);
    return;
  }
  const e = readExplanation(text, n, q);
  if ("bad" in e) return void (await again(e.bad));
  await db.update(E).set({ state: "draft", sentAt: null, text: e.text, model, ...stamp() }).where(mine);
}

const asksOf = (step: Step, qs: Explained[]): BatchAsk[] =>
  Array.from({ length: Math.ceil(qs.length / EXPLAIN_TOGETHER) }, (_, i) => qs.slice(i * EXPLAIN_TOGETHER, (i + 1) * EXPLAIN_TOGETHER)).map((some) => ({
    item: some.map((q) => q.id).join(","),
    ...(step === "solve" ? solveAsk(some) : explainAsk(some)),
    maxOutputTokens: 6000,
    temperature: step === "solve" ? 0 : 0.3,
    schema: step === "solve" ? SOLVE_SHAPE : WRITE_SHAPE,
  }));

/** Rows that wait for a step, claimed for this run; a claim older than four days was lost. */
async function claim(step: Step, limit: number): Promise<Explained[]> {
  const free = or(isNull(E.sentAt), lt(E.sentAt, new Date(Date.now() - 4 * 86_400_000)));
  const ids = db.select({ id: E.questionId }).from(E).where(and(eq(E.state, step), free)).orderBy(asc(E.updatedAt)).limit(limit).for("update", { skipLocked: true });
  const rows = await db.update(E).set({ sentAt: new Date(), tries: sql`${E.tries} + 1`, ...stamp() }).where(inArray(E.questionId, ids)).returning({ id: E.questionId, basis: E.basis });
  const now = await load(rows.map((r) => r.id));
  return rows.flatMap((r) => {
    const q = now.get(r.id);
    return q && hashed(q) === r.basis ? [q] : [];
  });
}

async function takeIn(step: Step, replies: { item: string; text: string | null }[], model: string): Promise<number> {
  const ids = replies.flatMap((r) => r.item.split(","));
  const [now, rows] = await Promise.all([load(ids), ids.length ? db.select({ id: E.questionId, tries: E.tries }).from(E).where(inArray(E.questionId, ids)) : []]);
  let n = 0;
  for (const r of replies) {
    for (const [i, id] of r.item.split(",").entries()) {
      const q = now.get(id);
      const row = rows.find((x) => x.id === id);
      if (!q || !row) continue;
      await settle(step, q, r.text, i + 1, model, row.tries);
      n++;
    }
  }
  return n;
}

const release = (ids: string[]) => (ids.length ? db.update(E).set({ sentAt: null, tries: sql`greatest(${E.tries} - 1, 0)` }).where(inArray(E.questionId, ids)) : null);

/** True when the whole step went out as a batch. */
async function byBatch(step: Step): Promise<boolean> {
  const qs = await claim(step, PER_BATCH);
  if (!qs.length) return true;
  try {
    return !!(await sendBatch(KIND[step], TASK[step], asksOf(step, qs)));
  } catch (e) {
    const note = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    console.error("[explain] batch", note);
    await release(qs.map((q) => q.id));
    await db.insert(aiBatches).values({ kind: KIND[step], name: "refused", model: "", items: [], status: "failed", note, doneAt: new Date() });
    return false;
  }
}

/** A few at once, without a batch. */
async function byCalls(step: Step): Promise<number> {
  const qs = await claim(step, PER_RUN);
  let n = 0;
  for (const { item, ...ask } of asksOf(step, qs)) {
    const r = await completeJson({ ...ask, feature: TASK[step] }).catch((e: unknown) => (console.error("[explain]", e instanceof Error ? e.message : e), null));
    // Nobody answered: not the question's fault, it waits for the next run.
    if (!r) await release(item.split(","));
    else n += await takeIn(step, [{ item, text: r.text }], r.model);
  }
  return n;
}

/** The cron's turn: what is ready comes in, then the next go out. */
export async function explainRun(): Promise<{ settled: number; way: "batch" | "calls" | "off" | "marking" }> {
  let settled = 0;
  const target = await setting("questions.explainTo");
  if (batchReady()) {
    for (const step of ["solve", "write"] as const) {
      for (const b of await openBatches(KIND[step])) {
        const got = await collectBatch(b, TASK[step]).catch((e: unknown) => (console.error("[explain] collect", e instanceof Error ? e.message : e), null));
        if (!got) continue;
        if (got.ok) settled += await takeIn(step, got.replies, b.model);
        else await release(b.items.flatMap((i) => i.split(",")));
      }
    }
  }
  if (target <= 0) return { settled, way: "off" };
  await keepInStep();
  await takeUp(target);
  const [refused] = await db.select({ at: aiBatches.createdAt }).from(aiBatches).where(and(inArray(aiBatches.kind, Object.values(KIND)), eq(aiBatches.status, "failed"))).orderBy(desc(aiBatches.createdAt)).limit(1);
  const resting = !!refused && Date.now() - refused.at.getTime() < REST_DAYS * 86_400_000;
  if (batchReady() && !resting && (await byBatch("write")) && (await byBatch("solve"))) return { settled, way: "batch" };
  // Marking and people come first: ordinary calls share their limits.
  const [waiting] = await db.select({ id: gradingJobs.id }).from(gradingJobs).where(inArray(gradingJobs.status, ["queued", "processing"])).limit(1);
  if (waiting) return { settled, way: "marking" };
  settled += await byCalls("solve");
  settled += await byCalls("write");
  return { settled, way: "calls" };
}

/* ------------------------------------------------------------------------------------ the admin's page */

export const EXPLAIN_TABS = ["draft", "key", "approved", "rejected", "failed"] as const;
export type ExplainTab = (typeof EXPLAIN_TABS)[number];

export async function explainCounts() {
  const [by, [left], cost, [refused]] = await Promise.all([
    db.select({ state: E.state, n: sql<number>`count(*)::int` }).from(E).groupBy(E.state),
    db.select({ n: sql<number>`count(*)::int` }).from(questions).where(and(wanted, sql`not exists (select 1 from ${E} e where e.question_id = ${questions.id})`)),
    db.execute<{ usd: number }>(sql`select coalesce(sum(cost_usd), 0)::float8 as usd from ai_calls where feature in (${TASK.solve}, ${TASK.write})`),
    db.select({ note: aiBatches.note }).from(aiBatches).where(and(inArray(aiBatches.kind, Object.values(KIND)), eq(aiBatches.status, "failed"), sql`${aiBatches.createdAt} > now() - interval '7 days'`)).orderBy(desc(aiBatches.createdAt)).limit(1),
  ]);
  const n = (s: Row["state"]) => by.find((b) => b.state === s)?.n ?? 0;
  return { n, tried: by.reduce((a, b) => a + b.n, 0), working: n("solve") + n("write"), left: left?.n ?? 0, usd: Number(cost[0]?.usd ?? 0), refused: refused?.note ?? null };
}

export async function explainList(o: { tab: ExplainTab; subject?: string; page: number; per: number }) {
  const where: (SQL | undefined)[] = [eq(E.state, o.tab), o.subject ? eq(subjects.slug, o.subject) : undefined];
  const rows = await db
    .select({ total: totalRows, id: E.questionId, text: E.text, solved: E.solved, sure: E.sure, note: E.note, model: E.model, updatedAt: E.updatedAt, subject: subjects.nameEn, level: levels.nameEn })
    .from(E)
    .innerJoin(questions, eq(questions.id, E.questionId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .leftJoin(levels, eq(levels.id, questions.levelId))
    .where(and(...where))
    .orderBy(asc(E.updatedAt), E.questionId)
    .limit(o.per)
    .offset((o.page - 1) * o.per);
  const now = await load(rows.map((r) => r.id));
  return {
    rows: rows.map(({ total: _t, ...r }) => {
      void _t;
      const q = now.get(r.id)!;
      return { ...r, stem: q.stem, options: q.options, right: rightText(q) };
    }),
    total: rows[0]?.total ?? 0,
  };
}
export type ExplainRow = Awaited<ReturnType<typeof explainList>>["rows"][number];

/** Approve drafts (`text`: as the teacher changed it, for one). Only what is still a draft of the question as it is now. */
export async function approveExplanations(ids: string[], userId: string, text?: string): Promise<number> {
  const now = await load(ids);
  let n = 0;
  for (const id of ids) {
    const q = now.get(id);
    if (!q) continue;
    const done = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(E).where(and(eq(E.questionId, id), eq(E.state, "draft"))).for("update");
      const words = (ids.length === 1 && text?.trim()) || row?.text;
      if (!row || !words || row.basis !== hashed(q)) return false;
      const [put] = await tx
        .update(questions)
        .set({ explanation: words, updatedAt: new Date() })
        .where(and(eq(questions.id, id), sql`coalesce(btrim(${questions.explanation}), '') = ''`))
        .returning({ id: questions.id });
      if (!put) return false;
      await saveRevision(tx, id, userId, "Explanation approved (written by AI)");
      await tx.update(E).set({ state: "approved", text: words, reviewedBy: userId, reviewedAt: new Date(), ...stamp() }).where(eq(E.questionId, id));
      return true;
    });
    if (done) n++;
  }
  return n;
}

/** Not good: kept as rejected, so it isn't made again by itself. */
export const rejectExplanations = async (ids: string[], userId: string) =>
  (await db.update(E).set({ state: "rejected", reviewedBy: userId, reviewedAt: new Date(), ...stamp() }).where(and(inArray(E.questionId, ids), inArray(E.state, ["draft", "key", "failed"]))).returning({ id: E.questionId })).length;

/** "Our answer is right" (from the key list: on to the writing), or try a rejected or failed one once more. */
export async function goOnExplaining(ids: string[], userId: string): Promise<number> {
  const by = { sentAt: null, tries: 0, reviewedBy: userId, reviewedAt: new Date(), ...stamp() };
  const key = await db.update(E).set({ state: "write", ...by }).where(and(inArray(E.questionId, ids), eq(E.state, "key"))).returning({ id: E.questionId });
  const rest = ids.filter((id) => !key.some((k) => k.id === id));
  const again = rest.length ? await db.update(E).set({ state: "solve", text: null, ...by }).where(and(inArray(E.questionId, rest), inArray(E.state, ["rejected", "failed"]))).returning({ id: E.questionId }) : [];
  return key.length + again.length;
}
