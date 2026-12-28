import "server-only";

import { and, eq, inArray, not } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, quoteAuthors as people, quotes, quoteTags } from "@/lib/db/schema";
import { SAYING, type ItemMeta } from "@/lib/feed/learn-rules";
import type { Locale } from "@/lib/i18n/config";

import { quietOf } from "./queries";

/** Topics of a quote as the feed's memory keeps them: its main topic first, then its tags. */
export const sayingTopics = (q: { category: string | null; tags: string[] }) => [...new Set([q.category, ...q.tags].filter((x): x is string => !!x))].map((x) => SAYING + x);
/** An author as a "writer" of the memory; a member's id never has a dot. */
export const sayingAuthor = (slug: string | null) => (slug ? `q.${slug}` : null);

/** What the memory may learn from these quotes; quiet ones (lib/quotes/quiet.ts) are left out. */
export async function quoteMeta(ids: string[]): Promise<{ id: string; meta: ItemMeta }[]> {
  if (!ids.length) return [];
  const rows = await db
    .select({ id: quotes.id, category: categories.slug, tags: quotes.tags, author: people.slug })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .where(and(inArray(quotes.id, ids), eq(quotes.status, "published"), not(quietOf)));
  return rows.map((r) => ({ id: r.id, meta: { topics: sayingTopics(r), author: sayingAuthor(r.author), kind: "quote" } }));
}

/** Names for "say:courage" in the reader's own list of interests. */
export async function sayingNames(topics: string[], locale: Locale): Promise<Record<string, string>> {
  if (!topics.length) return {};
  const slugs = topics.map((t) => t.slice(SAYING.length));
  const [tags, cats] = await Promise.all([
    db.select({ slug: quoteTags.slug, bn: quoteTags.nameBn, en: quoteTags.nameEn }).from(quoteTags).where(inArray(quoteTags.slug, slugs)),
    db.select({ slug: categories.slug, bn: categories.nameBn, en: categories.nameEn }).from(categories).where(inArray(categories.slug, slugs)),
  ]);
  const what = locale === "en" ? "Quotes" : "বাণী";
  return Object.fromEntries([...tags, ...cats].map((r) => [SAYING + r.slug, `${what}: ${locale === "en" ? r.en || r.bn : r.bn || r.en}`]));
}
