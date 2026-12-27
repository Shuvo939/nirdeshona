import "server-only";

import { and, count, eq, gt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { auditLog, feedInterests } from "@/lib/db/schema";
import { topicNames } from "@/lib/feed/learn";

/** A topic is shown to staff only when at least this many members care: a count, never a person. */
export const MIN_PEOPLE = 3;

export type Rising = { key: string; name: string; people: number; fresh: number };

/** What members are reading about: how many in all, and how many this week, most of this week first. */
export async function risingTopics(limit = 8): Promise<Rising[]> {
  const fresh = sql<number>`count(*) filter (where ${feedInterests.updatedAt} > now() - interval '7 days')::int`;
  const rows = await db
    .select({ key: feedInterests.key, people: sql<number>`count(*)::int`, fresh })
    .from(feedInterests)
    .where(and(gt(feedInterests.score, 1), sql`${feedInterests.key} like 't:%'`, sql`${feedInterests.key} not like 't:lvl:%'`))
    .groupBy(feedInterests.key)
    .having(sql`count(*) >= ${MIN_PEOPLE}`)
    .orderBy(sql`3 desc, 2 desc`)
    .limit(limit);
  const topics = rows.map((r) => ({ ...r, key: r.key.slice(2) }));
  const names = await topicNames(topics.map((r) => r.key), "en").catch(() => ({}) as Record<string, string>);
  return topics.map((r) => ({ ...r, name: names[r.key] ?? r.key }));
}

/** The console queue an audit action belongs to. */
const QUEUES: [RegExp, string][] = [
  [/^disha\./, "disha"],
  [/^purchase\./, "purchases"],
  [/^(blog|article)\./, "blog"],
  [/^writer\./, "writers"],
  [/^grade\./, "review"],
  [/^(comment|forum|moderation|review)\./, "reports"],
  [/^message\./, "inbox"],
];
export const queueOf = (action: string): string | null => QUEUES.find(([re]) => re.test(action))?.[1] ?? null;

/** How often this person did each kind of work in the last 60 days, so their own queues come first. */
export async function myQueues(userId: string): Promise<Record<string, number>> {
  const rows = await db
    .select({ action: auditLog.action, n: count() })
    .from(auditLog)
    .where(and(eq(auditLog.actorId, userId), gt(auditLog.createdAt, sql`now() - interval '60 days'`)))
    .groupBy(auditLog.action);
  const out: Record<string, number> = {};
  for (const r of rows) {
    const q = queueOf(r.action);
    if (q) out[q] = (out[q] ?? 0) + Number(r.n);
  }
  return out;
}
