import { and, eq, inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { categories, feedPriority, quotes } from "@/lib/db/schema";

import { sitesIn, startOf } from "./start-rules";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = PgDatabase<PgQueryResultHKT, any, any>;

/**
 * Gives every quote its starting priority: new ones a row, changed ones a new start (the score moves along by
 * the same step). A start staff chose stays. Run by the seed, the nightly job and when a quote is saved.
 */
export async function quoteStarts(db: DB, ids?: string[]): Promise<number> {
  const rows = await db
    .select({ id: quotes.id, text: quotes.text, tags: quotes.tags, category: categories.slug, state: quotes.sourceState, translator: quotes.translator, note: quotes.staffNote, start: feedPriority.start, staff: feedPriority.byStaff })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(feedPriority, eq(feedPriority.itemId, sql`'s:' || ${quotes.id}`))
    .where(and(ids ? inArray(quotes.id, ids) : undefined));
  const list = rows.flatMap((q) => {
    if (q.staff) return [];
    const s = startOf({ text: q.text, category: q.category, tags: q.tags, checked: q.state === "checked", translated: !!q.translator, sites: sitesIn(q.note) });
    return s.start === q.start ? [] : [{ itemId: `s:${q.id}`, section: "quote", start: s.start, reasons: s.reasons, score: s.start }];
  });
  for (let i = 0; i < list.length; i += 300)
    await db
      .insert(feedPriority)
      .values(list.slice(i, i + 300))
      .onConflictDoUpdate({ target: feedPriority.itemId, set: { start: sql`excluded.start`, reasons: sql`excluded.reasons`, score: sql`least(100, greatest(1, ${feedPriority.score} + excluded.start - ${feedPriority.start}))` } });
  return list.length;
}
