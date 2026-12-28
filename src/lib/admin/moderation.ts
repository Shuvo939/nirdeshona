import "server-only";

import { and, count, desc, eq, gt, inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { media, moderationEvents, moderationTerms, users } from "@/lib/db/schema";
import { publicUrl } from "@/lib/storage/url";

/* Reads for /admin/moderation (the content filter's dashboard). */

const PAGE = 40;

export async function moderationStats(days = 7) {
  const since = new Date(Date.now() - days * 86_400_000);
  const [byAction, byCategory, bySurface, open] = await Promise.all([
    db.select({ action: moderationEvents.action, n: count() }).from(moderationEvents).where(gt(moderationEvents.createdAt, since)).groupBy(moderationEvents.action),
    db
      .select({ category: sql<string>`unnest(${moderationEvents.categories})`, n: count() })
      .from(moderationEvents)
      .where(gt(moderationEvents.createdAt, since))
      .groupBy(sql`1`)
      .orderBy(desc(count())),
    db.select({ surface: moderationEvents.surface, n: count() }).from(moderationEvents).where(gt(moderationEvents.createdAt, since)).groupBy(moderationEvents.surface).orderBy(desc(count())),
    db
      .select({ n: count() })
      .from(moderationEvents)
      .where(and(eq(moderationEvents.reviewed, false), inArray(moderationEvents.action, ["warn_ack", "image_review", "care"]))),
  ]);
  return { byAction, byCategory, bySurface, open: open[0]?.n ?? 0 };
}

export async function moderationEventList(filter: string | undefined, page: number) {
  const where: SQL[] = [];
  if (filter === "open") where.push(eq(moderationEvents.reviewed, false), inArray(moderationEvents.action, ["warn_ack", "image_review", "care"]));
  else if (filter && filter !== "all") where.push(eq(moderationEvents.action, filter));
  const rows = await db
    .select({ total: totalRows, e: moderationEvents, name: users.name, username: users.username, mediaKey: media.key, mediaBucket: media.bucket })
    .from(moderationEvents)
    .leftJoin(users, eq(users.id, moderationEvents.userId))
    .leftJoin(media, sql`${media.id}::text = ${moderationEvents.ref}`)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(moderationEvents.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
  return {
    pages: paged(rows, page, PAGE).pages,
    rows: rows.map((r) => ({ ...r, image: r.mediaKey && r.mediaBucket === "public" ? publicUrl(r.mediaKey) : null })),
  };
}

export async function moderationTermList() {
  return db.select().from(moderationTerms).orderBy(desc(moderationTerms.createdAt));
}
