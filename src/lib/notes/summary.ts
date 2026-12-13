import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { myNotes } from "@/lib/courses";
import { db } from "@/lib/db";
import { courses, noteSummaries } from "@/lib/db/schema";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { MIN_WORDS, notesText, noteWords, parseSummary, summaryPrompt, textHash, type Summary, type SummaryLang } from "./summary-rules";

/*
 * AI summaries of a person's own lesson notes, one course at a time (Step 18, plan feature
 * `ai.summary`, site cap Admin → Settings → AI budget → summary). The result is kept per person,
 * course and language; asking again with unchanged notes returns it without an AI call or a
 * count. Personal details are removed from the notes before they are sent.
 */

export type SummaryResult =
  | ({ ok: true; cached: boolean; remaining: number | null; createdAt: string } & Summary)
  | { ok: false; error: "empty" | "too_short" | "exam" | "quota" | "busy" | "unavailable" };

export async function summaryAllowance(userId: string) {
  const e = await entitlement(userId, "ai.summary");
  return { allowed: e.allowed, remaining: e.remaining };
}

/** Saved summaries of this person (for showing them without asking again). */
export async function mySummaries(userId: string) {
  return db
    .select({ courseId: noteSummaries.courseId, lang: noteSummaries.lang, summary: noteSummaries.summary, cards: noteSummaries.cards, createdAt: noteSummaries.createdAt })
    .from(noteSummaries)
    .where(eq(noteSummaries.userId, userId));
}

export async function summarizeCourse(input: { userId: string; courseId: string; lang: SummaryLang }): Promise<SummaryResult> {
  const notes = await myNotes(input.userId, input.courseId);
  if (!notes.length) return { ok: false, error: "empty" };
  if (noteWords(notes) < MIN_WORDS) return { ok: false, error: "too_short" };
  const text = notesText(notes);
  const hash = textHash(text, input.lang);

  const [saved] = await db
    .select()
    .from(noteSummaries)
    .where(and(eq(noteSummaries.userId, input.userId), eq(noteSummaries.courseId, input.courseId), eq(noteSummaries.lang, input.lang)))
    .limit(1);
  if (saved && saved.notesHash === hash) {
    const { remaining } = await summaryAllowance(input.userId);
    return { ok: true, cached: true, remaining, summary: saved.summary, cards: saved.cards, createdAt: saved.createdAt.toISOString() };
  }

  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(input.userId)) return { ok: false, error: "exam" };
  const allowance = await summaryAllowance(input.userId);
  if (!allowance.allowed) return { ok: false, error: "quota" };

  const [course] = await db.select({ title: courses.title }).from(courses).where(eq(courses.id, input.courseId)).limit(1);
  let parsed: Summary | null = null;
  try {
    const r = await completeJson({ system: summaryPrompt(input.lang, course?.title ?? ""), user: text, maxOutputTokens: 1400, temperature: 0.3, feature: "summary" });
    parsed = parseSummary(r.text);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[notes summary] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!parsed) return { ok: false, error: "unavailable" };

  const now = new Date();
  await db
    .insert(noteSummaries)
    .values({ userId: input.userId, courseId: input.courseId, lang: input.lang, notesHash: hash, summary: parsed.summary, cards: parsed.cards, createdAt: now })
    .onConflictDoUpdate({
      target: [noteSummaries.userId, noteSummaries.courseId, noteSummaries.lang],
      set: { notesHash: hash, summary: parsed.summary, cards: sql`excluded.cards`, createdAt: now },
    });
  await recordUse(input.userId, "ai.summary");
  const remaining = allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1);
  return { ok: true, cached: false, remaining, ...parsed, createdAt: now.toISOString() };
}
