import "server-only";

import { and, asc, eq, isNull } from "drizzle-orm";

import { AiBudgetError } from "@/lib/ai";
import { mayMark } from "@/lib/ai/markers";
import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser } from "@/lib/ai/run";
import { db } from "@/lib/db";
import { toolRuns } from "@/lib/db/schema";
import { stripPersonal } from "@/lib/help/agent-core";
import type { RunData } from "@/lib/study/run-rules";
import { saveRun } from "@/lib/study/runs";

import { bankQuestion, withAnswers } from "./bank";
import { WRITING_CONTRACT } from "./contract";
import { checksFor } from "./checks-store";
import { plainChecks } from "./checks";
import { enough, readFeedback, systemPrompt, userPrompt, withoutMarks, type Feedback, type Mistake, type Part, type WritingInput, type WritingLang } from "./rules";

/*
 * Practice feedback on a written answer (Step 18). Signed-in only, paid with AI credits (lib/credits).
 * Whoever's AI judges, it works from the same checks: a teacher's approved ones, or those our AI wrote once for the
 * question without seeing any answer (checks-store). Code adds the marks.
 * Closed while the person has a live exam running, so it can't be used on a running paper.
 * Personal details are removed before the AI call. The result goes to the person's own history
 * (lib/study/runs) unless they keep none.
 */

export type WritingRequest = { question: string; parts: Part[]; level: string | null; bankId?: string | null; parentId?: string | null; lang: WritingLang };
export type WritingResult = { ok: true; /** Their own AI made it. */ own?: boolean; remaining: number | null; runId: string | null; feedback: Feedback } | { ok: false; error: "too_short" | "gone" | "exam" | "quota" | "limit" | "price" | "busy" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

export async function checkWriting(userId: string, req: WritingRequest): Promise<WritingResult> {
  const bank = req.bankId ? await bankQuestion(req.bankId) : null;
  if (req.bankId && !bank) return { ok: false, error: "gone" };
  const question = bank ? bank.q.stem : req.question;
  const parts = bank ? withAnswers(bank.q, req.parts.map((p) => p.answer)) : req.parts;
  const level = bank ? bank.q.level : req.level;
  if (!enough(parts)) return { ok: false, error: "too_short" };
  const asked = { question: stripPersonal(question), parts: parts.map(({ label, question: q, marks }) => ({ label, marks, ...(q ? { question: q } : {}) })), level, ...(bank ? { criteria: bank.criteria, key: bank.key } : {}) };
  const clean: WritingInput = { question: asked.question, parts: parts.map((p) => ({ ...p, answer: stripPersonal(p.answer) })), level, checks: [], key: bank?.key };
  /** Checks of its own: without them there is an opinion, never marks. */
  let fair = true;
  const prepare = async (own: boolean) => {
    const set = bank?.checks ? { checks: bank.checks, sample: "" } : await checksFor(asked, { userId, free: own }).catch((err: unknown) => {
      if (!own) throw err;
      return null;
    });
    if (!set && !own) throw new Error("no checks for this question");
    fair = !!set;
    clean.checks = set?.checks ?? plainChecks(parts, req.lang);
    clean.sample = set?.sample;
  };
  const r = await runForUser({
    userId,
    action: "writing",
    contract: WRITING_CONTRACT,
    context: () => ({ lang: req.lang, input: clean }),
    request: async ({ own }) => {
      await prepare(own);
      return { system: systemPrompt(req.lang, clean.level, { parts: clean.parts.length, key: !!clean.key }), user: userPrompt(clean) };
    },
    parse: (text) => readFeedback(text, clean, req.lang).value,
  }).catch((err: unknown) => {
    console.warn("[writing] checks", err instanceof Error ? err.message : err);
    return { ok: false as const, error: err instanceof AiBudgetError ? ("busy" as const) : ("unavailable" as const) };
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  // A model that hasn't passed our marking test may say what it thinks, but gives no marks.
  const own = r.source === "user" || undefined;
  const feedback = !fair ? { ...withoutMarks(r.value), noChecks: true } : own && !(await mayMark(r.provider, r.model, bank?.subject ?? undefined)) ? withoutMarks(r.value) : r.value;
  const runId = await saveRun(userId, "writing", {
    title: question,
    input: { question, parts, level: req.bankId ? null : req.level, bankId: req.bankId ?? null },
    result: feedback,
    ...(feedback.unmarked ? {} : { score: feedback.score, max: feedback.marks }),
    parentId: req.parentId,
  });
  return { ok: true, own, remaining: r.remaining, runId, feedback };
}

export type WritingProgress = { points: { id: string; at: string; pct: number }[]; mistakes: { key: Mistake; n: number }[]; checked: number };

/** The last 20 checks: how the marks moved, and the mistakes that keep coming back (at least twice). */
export async function writingProgress(userId: string): Promise<WritingProgress> {
  const rows = await db
    .select({ id: toolRuns.id, at: toolRuns.createdAt, score: toolRuns.score, max: toolRuns.max, result: toolRuns.result })
    .from(toolRuns)
    .where(and(eq(toolRuns.userId, userId), eq(toolRuns.tool, "writing"), isNull(toolRuns.trashedAt)))
    .orderBy(asc(toolRuns.createdAt))
    .limit(500);
  const last = rows.slice(-20);
  const count = new Map<Mistake, number>();
  for (const r of last) for (const m of (r.result as RunData["writing"]["result"]).mistakes ?? []) count.set(m, (count.get(m) ?? 0) + 1);
  return {
    checked: rows.length,
    points: last.filter((r) => r.max).map((r) => ({ id: r.id, at: r.at.toISOString(), pct: Math.round(((r.score ?? 0) / r.max!) * 100) })),
    mistakes: [...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([key, n]) => ({ key, n })),
  };
}
