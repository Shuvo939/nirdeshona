import "server-only";

import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/lib/db";
import { dishaReplies, dishaReports, sathiAnswers } from "@/lib/db/schema";
import { env } from "@/lib/env";

import { forgetLearned } from "./learned";
import { AUTO_REASON, HIDE_AFTER, pageOf } from "./report-rules";
import { normalize } from "./search";
import { stripPersonal } from "./agent-core";
import { topicOf } from "./topics";

/*
 * Every answer Disha gives is counted (disha_replies) without who asked, so the admin sees what people
 * ask, where answers come from and whether they help. The reader's browser gets the row's id and rates
 * with it.
 */

type Answer = { lang: string; source: string; sourceId?: string; error?: string; model?: string; version?: string };

/** Count an answer, after the response is sent. Returns the id the reader rates with. */
export function countReply(r: Answer, about: { question: string; path?: string; member: boolean; ms: number }): string {
  const id = crypto.randomUUID();
  const page = pageOf(about.path);
  // Feelings and small talk are nobody's business: counted, not kept.
  const talk = r.source === "smalltalk" || r.source === "chat";
  const save = () =>
    db
      .insert(dishaReplies)
      .values({
        id,
        locale: r.lang,
        query: talk ? null : normalize(stripPersonal(about.question)).slice(0, 200) || null,
        source: r.error ? "error" : r.source,
        sourceId: r.sourceId ?? null,
        topic: topicOf(about.question, r.source, page),
        page,
        member: about.member,
        ms: Math.min(about.ms, 600_000),
        error: r.error ?? null,
        model: r.model ?? null,
        version: r.version ?? null,
      })
      .catch((e: unknown) => console.warn("[disha] count", e instanceof Error ? e.message : e));
  try {
    after(save);
  } catch {
    void save();
  }
  return id;
}

/** Tells two voters apart without saying who they are. */
export async function voter(who: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(`disha:${env("AUTH_SECRET") ?? "nd"}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(who)))].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The learned answer behind a reply: the one it was read from, or the one a new AI answer was kept as. */
async function learnedOf(r: typeof dishaReplies.$inferSelect) {
  const id = r.sourceId?.startsWith("learned:") ? r.sourceId.slice(8) : null;
  if (!id && (r.source !== "ai" || !r.query)) return null;
  const [row] = await db
    .select()
    .from(sathiAnswers)
    .where(id ? eq(sathiAnswers.id, id) : and(eq(sathiAnswers.locale, r.locale), eq(sql`left(${sathiAnswers.norm}, 200)`, r.query!)))
    .limit(1);
  return row ?? null;
}

/** One tap: helpful or not. A changed mind replaces the first answer. False when there is no such reply. */
export async function rateReply(id: string, helpful: boolean, who: string | { by: string }): Promise<boolean> {
  const [old] = await db.select().from(dishaReplies).where(eq(dishaReplies.id, id));
  if (!old) return false;
  const rating = helpful ? 1 : -1;
  const by = typeof who === "string" ? await voter(who) : who.by;
  // Only the person who rated first may change it.
  const done = await db
    .update(dishaReplies)
    .set({ rating, ratedBy: by })
    .where(and(eq(dishaReplies.id, id), or(isNull(dishaReplies.ratedBy), and(eq(dishaReplies.ratedBy, by), sql`${dishaReplies.rating} <> ${rating}`))))
    .returning({ id: dishaReplies.id });
  if (!done.length) return true;
  const learned = await learnedOf(old);
  if (!learned) return true;
  const add = (col: typeof sathiAnswers.helped | typeof sathiAnswers.unhelpful, n: number) => sql`greatest(0, ${col} + ${n})`;
  const undo = old.rating === null ? 0 : -1;
  await db
    .update(sathiAnswers)
    .set(helpful ? { helped: add(sathiAnswers.helped, 1), unhelpful: add(sathiAnswers.unhelpful, undo) } : { unhelpful: add(sathiAnswers.unhelpful, 1), helped: add(sathiAnswers.helped, undo) })
    .where(eq(sathiAnswers.id, learned.id));
  if (!helpful && learned.source === "ai" && learned.status === "live") await hideIfUnhelpful(learned);
  return true;
}

async function hideIfUnhelpful(a: typeof sathiAnswers.$inferSelect) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(distinct ${dishaReplies.ratedBy})::int` })
    .from(dishaReplies)
    .where(and(eq(dishaReplies.rating, -1), sql`${dishaReplies.createdAt} >= ${a.updatedAt.toISOString()}::timestamptz - interval '1 minute'`, or(eq(dishaReplies.sourceId, `learned:${a.id}`), and(eq(dishaReplies.source, "ai"), eq(dishaReplies.locale, a.locale), eq(dishaReplies.query, a.norm.slice(0, 200))))));
  if (n < HIDE_AFTER) return;
  const hidden = await db
    .update(sathiAnswers)
    // Two people said so: out of use until it has been checked.
    .set({ status: "hidden", checking: "want", updatedAt: new Date() })
    .where(and(eq(sathiAnswers.id, a.id), eq(sathiAnswers.status, "live")))
    .returning({ id: sathiAnswers.id });
  if (!hidden.length) return;
  forgetLearned();
  await db.insert(dishaReports).values({ locale: a.locale, reason: AUTO_REASON, question: a.question, norm: a.norm, answer: a.answers[0] ?? "", source: "learned", sourceId: `learned:${a.id}`, model: a.model });
}

/** "Was this conversation any help?", kept with its last answer. */
export async function rateChat(id: string, helpful: boolean): Promise<boolean> {
  const done = await db
    .update(dishaReplies)
    .set({ chatRating: helpful ? 1 : -1 })
    .where(eq(dishaReplies.id, id))
    .returning({ id: dishaReplies.id });
  return done.length > 0;
}

/** Counts and settled reports are erased after a while (the 3-hourly cron). */
export async function purgeReplies(days: number, now = Date.now()) {
  const before = new Date(now - days * 86_400_000);
  const replies = await db.delete(dishaReplies).where(lt(dishaReplies.createdAt, before)).returning({ id: dishaReplies.id });
  const reports = await db.delete(dishaReports).where(lt(dishaReports.createdAt, before)).returning({ id: dishaReports.id });
  return { replies: replies.length, reports: reports.length };
}
