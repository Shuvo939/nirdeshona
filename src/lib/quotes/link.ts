import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { quoteAuthors, quotes } from "@/lib/db/schema";

import { authorKey, authorKeys, authorSlug } from "./authors";

/*
 * Ties quotes to their authors by name, whatever the spelling. Used when a quote is saved and by the content
 * seed at every deploy (scripts/content/quote-authors.ts); running it again changes nothing.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = PgDatabase<PgQueryResultHKT, any, any>;
export type AuthorIndex = Map<string, string>;

export async function authorIndex(db: DB): Promise<AuthorIndex> {
  const rows = await db.select({ id: quoteAuthors.id, nameBn: quoteAuthors.nameBn, nameEn: quoteAuthors.nameEn, aliases: quoteAuthors.aliases, mergedInto: quoteAuthors.mergedInto }).from(quoteAuthors);
  const index: AuthorIndex = new Map();
  for (const r of rows) for (const k of authorKeys(r)) if (!index.has(k) || !r.mergedInto) index.set(k, r.mergedInto ?? r.id);
  return index;
}

/** The author with this name; a new one (name only) when nobody has it. */
export async function authorFor(db: DB, name: string, locale: string, index?: AuthorIndex): Promise<string> {
  const known = (index ?? (await authorIndex(db))).get(authorKey(name));
  if (known) return known;
  const id = randomUUID();
  const latin = /[a-z]/i.test(name);
  const base = authorSlug(name) || `a-${id.slice(0, 8)}`;
  const [taken] = await db.select({ id: quoteAuthors.id }).from(quoteAuthors).where(eq(quoteAuthors.slug, base)).limit(1);
  await db.insert(quoteAuthors).values({ id, slug: taken ? `${base}-${id.slice(0, 4)}` : base, ...(latin || locale === "en" ? { nameEn: name.trim() } : { nameBn: name.trim() }) });
  index?.set(authorKey(name), id);
  return id;
}

/** Every quote without an author gets one. Returns how many were tied. */
export async function linkQuotes(db: DB): Promise<number> {
  const loose = await db.select({ author: quotes.author, locale: sql<string>`min(${quotes.locale})` }).from(quotes).where(isNull(quotes.authorId)).groupBy(quotes.author);
  if (!loose.length) return 0;
  const index = await authorIndex(db);
  const ties: Record<string, string> = {};
  for (const l of loose) {
    const authorId = await authorFor(db, l.author, l.locale, index);
    ties[l.author] = authorId;
  }
  // One statement for all of them.
  const done = await db
    .update(quotes)
    .set({ authorId: sql`(${JSON.stringify(ties)}::text::jsonb ->> ${quotes.author})::uuid` })
    .where(and(isNull(quotes.authorId), inArray(quotes.author, Object.keys(ties))))
    .returning({ id: quotes.id });
  return done.length;
}
