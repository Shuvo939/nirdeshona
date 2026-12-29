import "server-only";

import { eq } from "drizzle-orm";

import { rankFeed, type RankCandidate, type RankSignals } from "@/lib/blog/rank";
import { db } from "@/lib/db";
import { categories, quoteAuthorFollows, quoteAuthors as people, quoteLikes, quotes, quoteSaves } from "@/lib/db/schema";
import { learned, learnsFrom } from "@/lib/feed/learn";
import { priorities } from "@/lib/feed/priority";
import { priorityFactor, withNewTastes } from "@/lib/feed/priority-rules";
import { monthDay, seasonOf, timeFit } from "@/lib/feed/season";
import type { Locale } from "@/lib/i18n/config";
import { memo } from "@/lib/memo";

import { apart, ownLanguageFirst } from "./order";
import { quietOf, quotesByIds, shown, type QuoteItem } from "./queries";
import { sayingAuthor, sayingTopics } from "./meta";
import { textKey } from "./text-key";

/*
 * "For you" for quotes: the site's one feed engine (lib/blog/rank.ts, lib/feed/learn.ts) over quotes. What the
 * reader read, reacted to and saved, the authors they follow, and some of everything else. A quiet quote
 * (faith, politics) can be in the list, but on nobody's account.
 */
type Candidate = RankCandidate & { locale: string; by: string; quiet: boolean; /** Topic and tags in plain words, for the day (lib/feed/season.ts). */ about: string[]; /** Days the author was born or died. */ days: (string | null)[]; /** The same for a line and its translation. */ line: string };

/** The same for everyone; kept a few minutes. */
const candidates = () =>
  memo("quotes:candidates", 5 * 60_000, async (): Promise<Candidate[]> => {
    const rows = await db
      .select({
        id: quotes.id, text: quotes.text, original: quotes.original, locale: quotes.locale, tags: quotes.tags, name: quotes.author, category: categories.slug, author: people.slug, quiet: quietOf,
        bornDay: people.bornDay, diedDay: people.diedDay,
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
      // Likes and saves are in the quote's priority already.
      views: 0,
      reactions: 0,
      comments: 0,
      saves: 0,
      kind: "quote" as const,
      locale: r.locale,
      quiet: r.quiet,
      by: r.author ?? r.name,
      about: [r.category, ...r.tags].filter((x): x is string => !!x),
      days: [r.bornDay, r.diedDay],
      line: textKey(r.original || r.text),
    }));
  });

/** The writer's own day. */
const THEIR_DAY = 1.8;
/** Every quote with what it is worth today: its priority, and what the date and the hour ask for. */
async function lifted(now: number): Promise<Candidate[]> {
  const [cands, prio] = await Promise.all([candidates(), priorities("quote")]);
  const season = seasonOf(now);
  const today = monthDay(now);
  return cands.map((c) => ({ ...c, lift: priorityFactor(prio.get(c.id)) * timeFit(c.about, season) * (c.days.includes(today) ? THEIR_DAY : 1) }));
}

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
  const cands = (await lifted(Date.now())).filter((c) => !c.quiet && c.locale === o.locale);
  const ids = rankFeed(cands, { cats: o.topics }, { now: Date.now(), seed: o.seed }).slice(0, 2);
  return quotesByIds(o.locale, ids.map((id) => id.slice(2)));
}

const WEEK = 7 * 86_400_000;

export async function quotesForYou(o: { locale: Locale; userId: string | null; seed: string; skip: string[]; limit: number; /** A visitor's own browser history. */ signals?: RankSignals }): Promise<{ items: QuoteItem[]; more: boolean }> {
  const [all, mine, memory] = await Promise.all([lifted(Date.now()), o.userId ? history(o.userId) : null, o.userId ? learned(o.userId).catch(() => null) : null]);
  // A line that is here in the page's own language isn't shown in the other one too.
  const own = new Set(all.filter((c) => c.locale === o.locale).map((c) => c.line));
  const cands = all.filter((c) => c.locale === o.locale || !own.has(c.line));
  // Once the memory knows this reader's quotes, the older tallies only fill in.
  const known = memory && Object.keys(memory.profile.topics).some((k) => k.startsWith("say:"));
  const part = (r: Record<string, number> | undefined) => Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, known ? v * 0.3 : v]));
  const signals: RankSignals = o.userId
    ? { read: { ...mine?.read, ...memory?.state.read }, seen: memory?.state.seen, hidden: memory?.state.hidden, cats: part(mine?.cats), authors: part(mine?.authors), following: mine?.following, profile: memory?.profile }
    : (o.signals ?? {});
  const of = new Map(cands.map((c) => [c.id, c]));
  const ranked = rankFeed(cands, signals, { now: Date.now(), seed: o.seed }).map((id) => of.get(id)!);
  // Two in ten from topics this reader hasn't met; what they saw this week waits behind the rest.
  const tastes = { ...signals.cats, ...signals.profile?.topics };
  const knows = Object.keys(tastes).some((k) => k.startsWith("say:"));
  const met = new Set(memory?.state.recent ?? Object.entries(signals.seenAt ?? {}).filter(([, at]) => Date.now() - at < WEEK).map(([id]) => id));
  const mixed = knows ? withNewTastes(ranked, (c) => !c.quiet && !(c.topics ?? []).some((t) => (tastes[t] ?? 0) > 0)) : ranked;
  const order = apart(ownLanguageFirst([...mixed.filter((c) => !met.has(c.id)), ...mixed.filter((c) => met.has(c.id))], o.locale), (c) => c.by, (c) => c.about[0]);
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
