import "server-only";

import { and, desc, eq, getTableColumns, gte, ilike, inArray, isNotNull, lt, sql, type SQL } from "drizzle-orm";

import { estimateCost } from "@/lib/ai/prices";
import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { aiCalls, dishaReplies } from "@/lib/db/schema";

/* The admin's numbers about Disha (disha_replies: counts without who asked), and the lists behind them. */

/** Where an answer came from, in the admin's words. */
export const SOURCES = {
  knowledge: { label: "Own knowledge", from: ["kb", "help", "site"] },
  learned: { label: "Learned answers", from: ["learned"] },
  data: { label: "Account and live data", from: ["account", "data"] },
  ai: { label: "AI", from: ["ai"] },
  talk: { label: "Small talk", from: ["smalltalk", "chat"] },
  person: { label: "Passed to a person", from: ["handoff"] },
  none: { label: "No answer", from: ["fallback", "error"] },
} as const;
export type SourceKey = keyof typeof SOURCES;
/** Which of them a raw source ("kb") belongs to. */
export const groupOf = (raw: string | null): SourceKey | null => (Object.keys(SOURCES) as SourceKey[]).find((k) => (SOURCES[k].from as readonly (string | null)[]).includes(raw)) ?? null;
/** The name of a raw source ("kb") in the admin's words. */
export const sourceName = (raw: string | null) => Object.values(SOURCES).find((s) => (s.from as readonly (string | null)[]).includes(raw))?.label ?? raw ?? "unknown";
export const isSource = (v: string | undefined): v is SourceKey => !!v && v in SOURCES;

const DAY = 86_400_000;
export const RANGES = [1, 7, 30] as const;

async function numbers(from: Date, to: Date) {
  const inRange = and(gte(dishaReplies.createdAt, from), lt(dishaReplies.createdAt, to));
  const [[t], bySource, byTopic] = await Promise.all([
    db
      .select({
        n: sql<number>`count(*)::int`,
        up: sql<number>`(count(*) filter (where ${dishaReplies.rating} = 1))::int`,
        down: sql<number>`(count(*) filter (where ${dishaReplies.rating} = -1))::int`,
        chatUp: sql<number>`(count(*) filter (where ${dishaReplies.chatRating} = 1))::int`,
        chatDown: sql<number>`(count(*) filter (where ${dishaReplies.chatRating} = -1))::int`,
        ms: sql<number>`coalesce(avg(${dishaReplies.ms}), 0)::int`,
      })
      .from(dishaReplies)
      .where(inRange),
    db.select({ source: dishaReplies.source, n: sql<number>`count(*)::int` }).from(dishaReplies).where(inRange).groupBy(dishaReplies.source),
    db.select({ topic: dishaReplies.topic, n: sql<number>`count(*)::int`, down: sql<number>`(count(*) filter (where ${dishaReplies.rating} = -1))::int` }).from(dishaReplies).where(inRange).groupBy(dishaReplies.topic).orderBy(desc(sql`count(*)`)),
  ]);
  const sources = Object.fromEntries((Object.keys(SOURCES) as SourceKey[]).map((k) => [k, bySource.filter((s) => (SOURCES[k].from as readonly string[]).includes(s.source)).reduce((a, s) => a + s.n, 0)])) as Record<SourceKey, number>;
  return { ...t!, rated: t!.up + t!.down, sources, topics: byTopic };
}
export type DishaNumbers = Awaited<ReturnType<typeof numbers>>;

/** The last `days` days beside the same length before them. */
export async function dishaOverview(days: number, now = Date.now()) {
  const from = new Date(now - days * DAY);
  const [current, before] = await Promise.all([numbers(from, new Date(now + 60_000)), numbers(new Date(now - 2 * days * DAY), from)]);
  return { current, before };
}

/** What Disha's AI answers cost us, from our own estimate. Owners only. */
export async function dishaCost(days: number, now = Date.now()): Promise<number> {
  const rows = await db
    .select({ model: aiCalls.model, i: sql<number>`coalesce(sum(${aiCalls.inputTokens}), 0)::float`, o: sql<number>`coalesce(sum(${aiCalls.outputTokens}), 0)::float` })
    .from(aiCalls)
    .where(and(gte(aiCalls.createdAt, new Date(now - days * DAY)), inArray(aiCalls.feature, ["support", "tutor"]), eq(aiCalls.payer, "platform")))
    .groupBy(aiCalls.model);
  return rows.reduce((a, r) => a + estimateCost(r.model, r.i, r.o), 0);
}

const PER = 50;
export type QuestionFilter = { days: number; source?: SourceKey; topic?: string; rating?: "up" | "down"; locale?: string; q?: string; page: number };

/** What was asked, newest first: the list behind every number. */
export async function dishaQuestions(f: QuestionFilter) {
  const where: SQL[] = [gte(dishaReplies.createdAt, new Date(Date.now() - f.days * DAY))];
  if (f.source) where.push(inArray(dishaReplies.source, [...SOURCES[f.source].from]));
  if (f.topic) where.push(eq(dishaReplies.topic, f.topic));
  if (f.rating) where.push(eq(dishaReplies.rating, f.rating === "up" ? 1 : -1));
  if (f.locale) where.push(eq(dishaReplies.locale, f.locale));
  if (f.q) where.push(isNotNull(dishaReplies.query), ilike(dishaReplies.query, `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`));
  const rows = await db
    .select({ ...getTableColumns(dishaReplies), total: totalRows })
    .from(dishaReplies)
    .where(and(...where))
    .orderBy(desc(dishaReplies.createdAt))
    .limit(PER)
    .offset((f.page - 1) * PER);
  return paged(rows, f.page, PER);
}
