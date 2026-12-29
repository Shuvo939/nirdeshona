import "server-only";

import { and, asc, eq, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";

import { db } from "@/lib/db";
import { nudgeDisha } from "@/lib/registry/nudge";
import { articles } from "@/lib/db/schema";
import { opsStore } from "@/lib/ops/store";

/*
 * Scheduled publishing. A scheduled post has status "scheduled" and its go-live time in
 * published_at, so no public query shows it early. The time of the next one is kept in the
 * OpsStore Durable Object: the 10-minute cron reads only that and touches Postgres when a post is due.
 */

const NEXT = "publish.next";

/** Remember the next go-live time (call after scheduling or unscheduling a post). */
export async function refreshNextScheduled(): Promise<string | null> {
  const [row] = await db
    .select({ at: articles.publishedAt })
    .from(articles)
    .where(eq(articles.status, "scheduled"))
    .orderBy(asc(articles.publishedAt))
    .limit(1);
  const at = row?.at ? row.at.toISOString() : null;
  await opsStore().put(NEXT, at);
  return at;
}

/** Cron: publish every post whose time has come. Cheap when nothing is due (no database call). */
export async function publishDue(now = new Date()): Promise<{ published: number; next: string | null }> {
  const next = await opsStore().get<string | null>(NEXT);
  if (!next || new Date(next) > now) return { published: 0, next: next ?? null };
  const done = await db
    .update(articles)
    .set({ status: "published", updatedAt: sql`now()` })
    .where(and(eq(articles.status, "scheduled"), lte(articles.publishedAt, now)))
    .returning({ id: articles.id });
  if (done.length) {
    revalidatePath("/[lang]", "layout");
    clearShared(SHARED.content);
    nudgeDisha();
  }
  return { published: done.length, next: await refreshNextScheduled() };
}
