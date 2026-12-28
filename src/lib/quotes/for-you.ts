import "server-only";

import { eq, sql } from "drizzle-orm";

import { rankFeed, type RankCandidate, type RankSignals } from "@/lib/blog/rank";
import { db } from "@/lib/db";
import { categories, quoteAuthorFollows, quoteAuthors as people, quoteLikes, quotes, quoteSaves } from "@/lib/db/schema";
import { learned, learnsFrom } from "@/lib/feed/learn";
import type { Locale } from "@/lib/i18n/config";
import { memo } from "@/lib/memo";

import { apart, ownLanguageFirst } from "./order";
import { quietOf, quotesByIds, shown, type QuoteItem } from "./queries";
import { sayingAuthor, sayingTopics } from "./meta";

/*
 * "For you" for quotes: the site's one feed engine (lib/blog/rank.ts, lib/feed/learn.ts) over quotes. What the
 * reader read, reacted to and saved, the authors they follow, and some of everything else. A quiet quote
 * (faith, politics) can be in the list, but on nobody's account.
 */
type Candidate = RankCandidate & { locale: string; by: string; quiet: boolean };

/** The same for everyone; kept a few minutes. */
const candidates = () =>
  memo("quotes:candidates", 5 * 60_000, async (): Promise<Candidate[]> => {
    const rows = await db
      .select({
        id: quotes.id, locale: quotes.locale, tags: quotes.tags, name: quotes.author, category: categories.slug, author: people.slug, quiet: quietOf,
        likes: sql<number>`(select count(*)::int from quote_likes l where l.quote_id = ${quotes.id})`,
        saves: sql<number>`(select count(*)::int from quote_saves s where s.quote_id = ${quotes.id})`,
        comments: sql<number>`(select count(*)::int from comments c where c.quote_id = ${quotes.id} and c.status = 'visible')`,
      })
      .from(quotes)
      .leftJoin(categories, eq(categories.id, quotes.categoryId))
      .leftJoin(people, eq(people.id, quotes.authorId))
      .where(shown)
      .limit(5000);
    return rows.map((r) => ({
      id: `s:${r.id}`,
      categorySlug: r.quiet || !r.category ? null : sayingTopics({ category: r.category, tags: [] })[0],
      topics: r.quiet ? [] : sayingTopics(r),
      authorId: r.quiet ? null : sayingAuthor(r.author),
      // A good line does not age.
      publishedAt: null,
      views: 0,
      reactions: r.likes,
      comments: r.comments,
      saves: r.saves,
      kind: "quote" as const,
      locale: r.locale,
      quiet: r.quiet,
      by: r.author ?? r.name,
    }));
  });

/** What a member did with quotes before the memory knew quotes, and whom they follow. */
async function history(userId: string): Promise<RankSignals> {
  const [liked, saved, follows, learns] = await Promise.all([
    db.select({ id: quoteLikes.quoteId }).from(quoteLikes).where(eq(quoteLikes.userId, userId)).limit(1000),
    db.select({ id: quoteSaves.quoteId }).from(quoteSaves).where(eq(quoteSaves.userId, userId)).limit(1000),
    db.select({ slug: people.slug, quiet: people.quiet }).from(quoteAuthorFollows).innerJoin(people, eq(people.id, quoteAuthorFollows.authorId)).where(eq(quoteAuthorFollows.userId, userId)),
    learnsFrom(userId),
  ]);
  const following = follows.filter((f) => !f.quiet).map((f) => sayingAuthor(f.slug)!);
  // Already kept or liked: known, so newer ones come first. That much is order, not a guess about the reader.
  const read = Object.fromEntries([...liked, ...saved].map((x) => [`s:${x.id}`, 1]));
  if (!learns) return { following, read };
  const by = new Map((await candidates()).map((c) => [c.id, c]));
  const cats: Record<string, number> = {};
  const authors: Record<string, number> = {};
  for (const [list, w] of [[liked, 3], [saved, 4]] as const)
    for (const { id } of list) {
      const c = by.get(`s:${id}`);
      for (const t of c?.topics ?? []) cats[t] = (cats[t] ?? 0) + w;
      if (c?.authorId) authors[c.authorId] = (authors[c.authorId] ?? 0) + w;
    }
  return { following, read, cats, authors };
}

/**
 * Two quotes for the community feed, in the page's language: by the interests the feed has already read, so
 * no question more about the reader. Quiet ones stay in the quotes section, where people come for them.
 */
export async function sayingsForFeed(o: { locale: Locale; topics?: Record<string, number>; seed: string }): Promise<QuoteItem[]> {
  const cands = (await candidates()).filter((c) => !c.quiet && c.locale === o.locale);
  const ids = rankFeed(cands, { cats: o.topics }, { now: Date.now(), seed: o.seed }).slice(0, 2);
  return quotesByIds(o.locale, ids.map((id) => id.slice(2)));
}

export async function quotesForYou(o: { locale: Locale; userId: string | null; seed: string; skip: string[]; limit: number; /** A visitor's own browser history. */ signals?: RankSignals }): Promise<{ items: QuoteItem[]; more: boolean }> {
  const [cands, mine, memory] = await Promise.all([candidates(), o.userId ? history(o.userId) : null, o.userId ? learned(o.userId).catch(() => null) : null]);
  // Once the memory knows this reader's quotes, the older tallies only fill in.
  const known = memory && Object.keys(memory.profile.topics).some((k) => k.startsWith("say:"));
  const part = (r: Record<string, number> | undefined) => Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, known ? v * 0.3 : v]));
  const signals: RankSignals = o.userId
    ? { read: { ...mine?.read, ...memory?.state.read }, seen: memory?.state.seen, hidden: memory?.state.hidden, cats: part(mine?.cats), authors: part(mine?.authors), following: mine?.following, profile: memory?.profile }
    : (o.signals ?? {});
  const of = new Map(cands.map((c) => [c.id, c]));
  const ranked = rankFeed(cands, signals, { now: Date.now(), seed: o.seed }).map((id) => of.get(id)!);
  const order = apart(ownLanguageFirst(ranked, o.locale), (c) => c.by);
  const skip = new Set(o.skip);
  const left = order.filter((c) => !skip.has(c.id.slice(2)));
  // The last one shown counts as the neighbour of the first one here.
  const last = o.skip.length ? of.get(`s:${o.skip.at(-1)}`)?.by : undefined;
  if (last && left[0]?.by === last) {
    const i = left.findIndex((c) => c.by !== last);
    if (i > 0) left.unshift(...left.splice(i, 1));
  }
  return { items: await quotesByIds(o.locale, left.slice(0, o.limit).map((c) => c.id.slice(2))), more: left.length > o.limit };
}
