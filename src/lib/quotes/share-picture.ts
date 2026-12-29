import "server-only";

import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, media, quotes } from "@/lib/db/schema";

/*
 * The 1200 × 630 picture a link to a quote shows (quotes.share_image). Drawn by a staff member's browser;
 * `mark` ties it to the words it was drawn from, so a picture of older words is never kept.
 */
const mark = sql<string>`md5(concat_ws('|', ${quotes.text}, ${quotes.author}, ${quotes.source}, ${quotes.sourceState}))`;

export type MissingPicture = { id: string; text: string; author: string; source: string | null; locale: string; unsure: boolean; /** Its topic, which decides the look. */ topic: string | null; mark: string };

/** At most 25 at a time: the next visit goes on. */
export async function missingPictures(limit = 25): Promise<MissingPicture[]> {
  const rows = await db
    .select({ id: quotes.id, text: quotes.text, author: quotes.author, source: quotes.source, locale: quotes.locale, state: quotes.sourceState, topic: categories.slug, mark })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(eq(quotes.status, "published"), isNull(quotes.trashedAt), isNull(quotes.shareImage)))
    .orderBy(desc(quotes.createdAt))
    .limit(limit);
  return rows.map(({ state, ...r }) => ({ ...r, unsure: state !== "checked" }));
}

/** Keeps one picture; null when the words changed meanwhile or the file isn't a stored quote picture. */
export async function keepPicture(id: string, key: string, seen: string): Promise<{ no: number; category: string | null } | null> {
  const [file] = await db.select({ id: media.id }).from(media).where(and(eq(media.key, key), eq(media.bucket, "public"))).limit(1);
  if (!file || !/^quotes\//.test(key)) return null;
  const [q] = await db.update(quotes).set({ shareImage: key }).where(and(eq(quotes.id, id), sql`${mark} = ${seen}`)).returning({ no: quotes.no, categoryId: quotes.categoryId });
  if (!q) return null;
  const [c] = await db.execute<{ slug: string }>(sql`select slug from categories where id = ${q.categoryId}`);
  return { no: q.no, category: c?.slug ?? null };
}
