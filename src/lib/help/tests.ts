import "server-only";

import { and, desc, eq, gte, inArray, isNotNull, isNull, lt, ne, sql } from "drizzle-orm";

import { estimateCost } from "@/lib/ai/prices";
import { db } from "@/lib/db";
import { aiCalls, dishaTestRuns, dishaTests, users, type DishaTestResult } from "@/lib/db/schema";
import { isUniqueViolation } from "@/lib/db/errors";

import { stripPersonal, type Lang } from "./agent-core";
import { changedSince, wrongWith } from "./behaviour-rules";
import { draftBehaviour } from "./config";
import { dishaReply, type DishaTest } from "./disha";
import { groupOf, isSource, SOURCES } from "./disha-admin";
import { normalize } from "./search";

/*
 * Trying Disha from the admin. A question is asked as a guest or as a made-up new member on the free or Pro plan
 * (no account behind it, so nobody's data is read, counted, kept or charged), and the saved questions are run again
 * before a change goes live.
 */
export type TestAs = "guest" | "free" | "pro";
export const TEST_AS: Record<TestAs, string> = { guest: "A guest", free: "A new member, Free", pro: "A new member, Pro" };

export type Tried = { text: string; source: string; sourceId: string | null; group: string | null; why: string | null; model: string | null; version: string | null; cards: { title: string; href: string }[]; suggestions: string[]; login: boolean; handoff: boolean; error: string | null; ms: number; /** What it cost us, about. */ usd: number };

export async function tryDisha(q: { question: string; locale: Lang; as: TestAs; path: string; draft: boolean; withAi: boolean }): Promise<Tried> {
  const dry: DishaTest = { plan: q.as, noAi: !q.withAi, behaviour: q.draft ? (await draftBehaviour())?.data : undefined };
  const from = new Date();
  const r = await dishaReply({ message: q.question, history: [], uiLocale: q.locale, viewer: q.as === "guest" ? null : { id: `disha-test-${q.as}`, name: "Test" }, path: `/${q.locale}${q.path === "/" ? "" : q.path}`, dry });
  const ms = Date.now() - from.getTime();
  const calls = q.withAi && r.source === "ai" ? await db.select({ model: aiCalls.model, i: aiCalls.inputTokens, o: aiCalls.outputTokens }).from(aiCalls).where(and(gte(aiCalls.createdAt, from), inArray(aiCalls.feature, ["support", "tutor"]))) : [];
  return {
    text: r.text,
    source: r.error ? "error" : r.source,
    sourceId: r.sourceId ?? null,
    group: groupOf(r.error ? "error" : r.source),
    why: r.why ?? null,
    model: r.model ?? null,
    version: r.version ?? null,
    cards: (r.cards ?? []).map((c) => ({ title: c.title, href: c.href })),
    suggestions: r.suggestions,
    login: !!r.login,
    handoff: !!r.handoff,
    error: r.error ?? null,
    ms,
    usd: calls.reduce((a, c) => a + estimateCost(c.model, c.i ?? 0, c.o ?? 0), 0),
  };
}

/* ------------------------------------------------------------- saved questions */

const kept = isNull(dishaTests.trashedAt);
export const listTests = () => db.select().from(dishaTests).where(kept).orderBy(desc(dishaTests.createdAt)).limit(300);
export type SavedTest = typeof dishaTests.$inferSelect;

export type TestInput = { locale: Lang; question: string; as: TestAs; path: string; expectSource: string | null; expectId?: string | null; includes: string[]; reportId?: string | null };
/** Save a question, or change what is expected of the same one. */
export async function saveTest(v: TestInput, by: string): Promise<void> {
  const question = stripPersonal(v.question).trim().slice(0, 300);
  const row = { ...v, question, norm: normalize(question), expectId: v.expectId ?? null };
  await db
    .insert(dishaTests)
    .values({ ...row, createdBy: by })
    .onConflictDoUpdate({ target: [dishaTests.locale, dishaTests.norm, dishaTests.as, dishaTests.path], targetWhere: isNull(dishaTests.trashedAt), set: { expectSource: row.expectSource, expectId: row.expectId, includes: row.includes } });
}

export async function trashTest(id: string, by: string): Promise<boolean> {
  const done = await db
    .update(dishaTests)
    .set({ trashedAt: new Date(), trashedBy: by })
    .where(and(eq(dishaTests.id, id), kept))
    .returning({ id: dishaTests.id });
  return done.length > 0;
}
/** False when it isn't in the bin, or the same question was saved again since. */
export async function restoreTest(id: string): Promise<boolean> {
  try {
    const done = await db
      .update(dishaTests)
      .set({ trashedAt: null, trashedBy: null })
      .where(and(eq(dishaTests.id, id), isNotNull(dishaTests.trashedAt)))
      .returning({ id: dishaTests.id });
    return done.length > 0;
  } catch (e) {
    if (isUniqueViolation(e)) return false;
    throw e;
  }
}
export async function purgeTests(where: { id: string } | { before: Date }): Promise<number> {
  const done = await db
    .delete(dishaTests)
    .where(and(isNotNull(dishaTests.trashedAt), "id" in where ? eq(dishaTests.id, where.id) : lt(dishaTests.trashedAt, where.before)))
    .returning({ id: dishaTests.id });
  return done.length;
}

/* ------------------------------------------------------------- runs */

/** Start a run; the browser then asks for one question at a time (each may take seconds), so nothing times out. */
export async function startRun(o: { draft: boolean; withAi: boolean }, by: string): Promise<{ run: string; tests: { id: string; question: string }[] } | null> {
  const tests = await listTests();
  if (!tests.length) return null;
  const draft = o.draft ? await draftBehaviour() : null;
  if (o.draft && !draft) return null;
  const [run] = await db.insert(dishaTestRuns).values({ draft: o.draft, version: draft?.version ?? null, withAi: o.withAi, total: tests.length, by }).returning({ id: dishaTestRuns.id });
  return { run: run!.id, tests: tests.map((t) => ({ id: t.id, question: t.question })) };
}

export async function runOne(runId: string, testId: string): Promise<DishaTestResult | null> {
  const [[run], [t]] = await Promise.all([db.select().from(dishaTestRuns).where(and(eq(dishaTestRuns.id, runId), isNull(dishaTestRuns.finishedAt))), db.select().from(dishaTests).where(eq(dishaTests.id, testId))]);
  if (!run || !t) return null;
  const done = run.results.find((r) => r.test === t.id);
  if (done) return done;
  const r = await tryDisha({ question: t.question, locale: t.locale as Lang, as: t.as, path: t.path, draft: run.draft, withAi: run.withAi }).catch((e: unknown) => ({ text: "", source: "error", sourceId: null, group: "none", error: e instanceof Error ? e.message.slice(0, 120) : "failed", ms: 0, usd: 0 }));
  // Where AI wasn't asked, only the source can be checked.
  const skipped = !run.withAi && r.source === "ai";
  const wrong = wrongWith({ source: t.expectSource, id: t.expectId, includes: skipped ? [] : t.includes }, { group: r.group, sourceId: r.sourceId, text: r.text, error: r.error ?? undefined }, (g) => (isSource(g) ? SOURCES[g].label : g));
  const result: DishaTestResult = { test: t.id, question: t.question, as: t.as, path: t.path, ok: !wrong, why: wrong, source: r.source, sourceId: r.sourceId, answer: r.text.slice(0, 700), ms: r.ms, usd: r.usd };
  await db
    .update(dishaTestRuns)
    .set({ results: sql`${dishaTestRuns.results} || ${JSON.stringify([result])}::jsonb` })
    .where(eq(dishaTestRuns.id, runId));
  return result;
}

/** Done when every question has its result (one that was deleted meanwhile doesn't hold it up). */
export async function finishRun(runId: string): Promise<boolean> {
  const [run] = await db.select().from(dishaTestRuns).where(eq(dishaTestRuns.id, runId));
  if (!run || run.finishedAt) return !!run;
  const have = new Set(run.results.map((r) => r.test));
  const left = (await listTests()).filter((t) => t.createdAt <= run.startedAt && !have.has(t.id));
  if (left.length) return false;
  await db.update(dishaTestRuns).set({ finishedAt: new Date() }).where(eq(dishaTestRuns.id, runId));
  // The comparison needs the last runs only.
  await db.delete(dishaTestRuns).where(lt(dishaTestRuns.startedAt, new Date(Date.now() - 180 * 86_400_000)));
  return true;
}

export type RunRow = DishaTestResult & { since: "same" | "changed" | "new"; before: DishaTestResult | null };
/** A run beside the one before it. Without an id, the latest finished one. */
export async function getRun(id?: string) {
  const [run] = await db
    .select({ r: dishaTestRuns, by: users.name })
    .from(dishaTestRuns)
    .leftJoin(users, eq(users.id, dishaTestRuns.by))
    .where(id ? eq(dishaTestRuns.id, id) : isNotNull(dishaTestRuns.finishedAt))
    .orderBy(desc(dishaTestRuns.startedAt))
    .limit(1);
  if (!run) return null;
  const [before] = await db
    .select()
    .from(dishaTestRuns)
    .where(and(isNotNull(dishaTestRuns.finishedAt), ne(dishaTestRuns.id, run.r.id), lt(dishaTestRuns.startedAt, run.r.startedAt)))
    .orderBy(desc(dishaTestRuns.startedAt))
    .limit(1);
  const rows: RunRow[] = run.r.results.map((x) => {
    const old = before?.results.find((o) => o.test === x.test);
    return { ...x, before: old ?? null, since: changedSince(x, old) };
  });
  rows.sort((a, b) => Number(a.ok) - Number(b.ok) || Number(b.since === "changed") - Number(a.since === "changed"));
  return { ...run.r, by: run.by, rows, failed: rows.filter((x) => !x.ok).length, changed: rows.filter((x) => x.since === "changed").length, usd: rows.reduce((a, x) => a + x.usd, 0) };
}
export const listRuns = () =>
  db
    .select({ id: dishaTestRuns.id, draft: dishaTestRuns.draft, version: dishaTestRuns.version, withAi: dishaTestRuns.withAi, total: dishaTestRuns.total, failed: sql<number>`(select count(*)::int from jsonb_array_elements(${dishaTestRuns.results}) x where not (x->>'ok')::boolean)`, at: dishaTestRuns.startedAt, done: isNotNull(dishaTestRuns.finishedAt) })
    .from(dishaTestRuns)
    .orderBy(desc(dishaTestRuns.startedAt))
    .limit(10);
