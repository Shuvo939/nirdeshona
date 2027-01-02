import "server-only";

import { and, eq, sql } from "drizzle-orm";

import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser } from "@/lib/ai/run";
import { myNotes } from "@/lib/courses";
import { creditBalance } from "@/lib/credits";
import { db } from "@/lib/db";
import { courses, noteSummaries } from "@/lib/db/schema";

import { SUMMARY_CONTRACT } from "./contract";
import { MIN_WORDS, notesText, noteWords, parseSummary, summaryPrompt, textHash, type Summary, type SummaryLang } from "./summary-rules";

/*
 * AI summaries of a person's own lesson notes, one course at a time (Step 18,
 * paid with AI credits). The result is kept per person,
 * course and language; asking again with unchanged notes returns it without an AI call or a
 * charge. Personal details are removed from the notes before they are sent.
 */

export type SummaryResult =
  | ({ ok: true; /** Their own AI made it. */ own?: boolean; cached: boolean; remaining: number | null; createdAt: string } & Summary)
  | { ok: false; error: "empty" | "too_short" | "exam" | "quota" | "limit" | "price" | "busy" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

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
    const { total: remaining } = await creditBalance(input.userId);
    return { ok: true, cached: true, remaining, summary: saved.summary, cards: saved.cards, createdAt: saved.createdAt.toISOString() };
  }

  const now = new Date();
  let title = "";
  const r = await runForUser({
    userId: input.userId,
    action: "summary",
    ref: `course:${input.courseId}`,
    contract: SUMMARY_CONTRACT,
    context: () => ({ lang: input.lang, course: title, notes: text }),
    request: async () => {
      const [course] = await db.select({ title: courses.title }).from(courses).where(eq(courses.id, input.courseId)).limit(1);
      title = course?.title ?? "";
      return { system: summaryPrompt(input.lang, title), user: text };
    },
    parse: parseSummary,
    save: async (parsed) => {
      await db
        .insert(noteSummaries)
        .values({ userId: input.userId, courseId: input.courseId, lang: input.lang, notesHash: hash, summary: parsed.summary, cards: parsed.cards, createdAt: now })
        .onConflictDoUpdate({
          target: [noteSummaries.userId, noteSummaries.courseId, noteSummaries.lang],
          set: { notesHash: hash, summary: parsed.summary, cards: sql`excluded.cards`, createdAt: now },
        });
    },
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, own: r.source === "user" || undefined, cached: false, remaining: r.remaining, ...r.value, createdAt: now.toISOString() };
}
