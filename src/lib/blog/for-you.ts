import { memo } from "@/lib/memo";

import { roleAtLeast, type SessionUser } from "@/lib/auth/session";
import { feedByIds, feedCandidates, toFeedPost, viewerSignals } from "@/lib/blog/feed";
import { rankFeed, type RankSignals } from "@/lib/blog/rank";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { getCategory, getSection } from "@/lib/content/queries";
import { feedKindOf, mixedByIds, mixedOrder, type MixedItem } from "@/lib/feed/mixed";
import { learned, peerItems, seedTopics, tasteOf, topicChoices, topicNames } from "@/lib/feed/learn";
import { isThin, levelCategory, type Why } from "@/lib/feed/learn-rules";
import { feedActivities, studyOf } from "@/lib/feed/activity";
import { activityItem } from "@/lib/feed/activity-item";
import { studyTopics, weave, type Activity } from "@/lib/feed/activity-rules";
import { autoTopics } from "@/lib/feed/auto-topics";
import { topicVocab } from "@/lib/feed/topics";
import type { Locale } from "@/lib/i18n/config";

export const FEED_PAGE = 10;
const PAGE = FEED_PAGE;

// The blog section and a topic barely ever change: kept 5 min per isolate instead of read on every page.
export async function sectionAndCat(cat?: string) {
  const section = await memo("blog:sectionRow", 5 * 60_000, () => getSection(BLOG_SECTION));
  if (!section) return null;
  const found = cat ? await memo(`blog:cat:${section.id}:${cat}`, 5 * 60_000, () => getCategory(section.id, cat)) : null;
  const categoryId = found?.isActive ? found.id : null;
  if (cat && !categoryId) return null;
  return { section, categoryId };
}

/**
 * Each card's main topic and the reason it is in this reader's list, with topic names, so the
 * card's ⋯ can offer "not interested in <topic>" and "why am I seeing this?".
 */
async function annotate<T extends { id: string; categorySlug: string | null; thread?: MixedItem["thread"] }>(items: T[], why: Record<string, Why>, locale: Locale) {
  // A post's main topic: its blog topic or group; otherwise the subject (or level) found in its words.
  const vocab = await topicVocab().catch(() => []);
  const found = new Map(items.filter((i) => !i.categorySlug && i.thread).map((i) => [i.id, autoTopics(i.thread!.body, vocab, i.thread!.title ?? "")]));
  const topicOf = (i: T) => i.categorySlug ?? found.get(i.id)?.find((k) => k.startsWith("sub:")) ?? found.get(i.id)?.[0] ?? null;
  const keys = [...new Set(items.flatMap((i) => [topicOf(i), why[i.id]?.topic].filter((x): x is string => !!x)))];
  const names = keys.length ? await topicNames(keys, locale).catch(() => ({}) as Record<string, string>) : {};
  return items.map((i) => {
    const w = why[i.id] ?? { code: "explore" };
    const topic = topicOf(i);
    return { ...i, tune: { topic, topicName: topic ? (names[topic] ?? null) : null, why: { code: w.code, name: w.topic ? (names[w.topic] ?? null) : null } } };
  });
}

const merge = (a: Record<string, number> = {}, b: Record<string, number> = {}) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
};

export type Weights = Record<string, number>;
export type ForYouSignals = {
  read?: Weights;
  seen?: Weights;
  hidden?: string[];
  cats?: Weights;
  authors?: Weights;
  less?: Weights;
  prefs?: RankSignals["prefs"];
};

/**
 * One page of a reader's "for you" feed: the blog's, or the community mix (`mix`). Ranked from the
 * history their browser sends plus what the server has learned about them. Used by
 * POST /api/blog/feed and by the signed-in feed pages, which render the first page on the server.
 */
export async function forYouPage(b: { locale: Locale; cat?: string; offset: number; seed: string; mix?: boolean; signals: ForYouSignals; /** Activity cards already shown (pages so far), and the kinds the reader wants fewer of. */ page?: number; off?: string[] }, user: SessionUser | null) {
  const { locale, cat, offset, seed } = b;
  const kind = b.mix ? feedKindOf(cat) : null;
  const sc = await sectionAndCat(kind ? undefined : cat);
  if (!sc) return { items: [], more: false };
  const why: Record<string, Why> = {};
  // A new member (or one with almost no history) gets a few topics to pick from on the first page.
  // Their class is known: the feed starts from that, and there is nothing to ask.
  const start = async (known = false) => {
    if (!user || offset > 0 || known) return {};
    const mem = await learned(user.id).catch(() => null);
    if (mem && !isThin(mem.profile)) return {};
    return { thin: true, choices: await topicChoices(locale, sc.section.id, user.id).catch(() => []) };
  };
  if (b.mix && (!cat || kind)) {
    const study = user ? await studyOf(user.id).catch(() => null) : null;
    const topics = study?.learn ? studyTopics(study.results, study.enrolled.map((c) => c.subject).filter((x): x is string => !!x)) : {};
    const [order, extra, cards] = await Promise.all([
      mixedOrder({ locale, blogSectionId: sc.section.id, sort: "foryou", viewer: user ? { id: user.id } : null, signals: b.signals, seed, kind, follower: user?.id ?? null, why, level: levelCategory(study?.me?.level), study: topics }),
      start(!!study?.me),
      // Things to do between the posts: the whole feed only, not one kind of post.
      kind ? Promise.resolve([] as Activity[]) : feedActivities({ locale, page: b.page ?? Math.floor(offset / PAGE), seed, userId: user?.id ?? null, study, topics: merge(topics, b.signals.cats), off: b.off ?? b.signals.prefs?.off }).catch((e) => (console.error("[feed] activities", e instanceof Error ? e.message : e), [] as Activity[])),
    ]);
    const viewer = user ? { id: user.id, staff: roleAtLeast(user.role, "teacher") } : null;
    const items = await annotate(await mixedByIds(order.slice(offset, offset + PAGE), viewer, locale), why, locale);
    return { items: weave<(typeof items)[number] | ReturnType<typeof activityItem>, ReturnType<typeof activityItem>>(items, cards.map(activityItem)), more: order.length > offset + PAGE, ...extra };
  }
  const [cands, mine, mem, peers, extra, about, alike] = await Promise.all([
    feedCandidates(locale, sc.section.id, sc.categoryId),
    user ? viewerSignals(user.id, sc.section.id).catch((): RankSignals => ({})) : Promise.resolve({} as RankSignals),
    user ? learned(user.id).catch(() => null) : Promise.resolve(null),
    user ? peerItems(user.id).catch(() => ({}) as Record<string, number>) : Promise.resolve({} as Record<string, number>),
    start(),
    user ? seedTopics(user.id).catch(() => null) : Promise.resolve(null),
    user ? tasteOf(user.id) : Promise.resolve({}),
  ]);
  const s = b.signals;
  const signals: RankSignals = {
    read: merge(merge(s.read, mine.read), mem?.state.read),
    seen: merge(s.seen, mem?.state.seen),
    hidden: [...(s.hidden ?? []), ...(mem?.state.hidden ?? [])],
    cats: merge(merge(s.cats, mine.cats), about?.topics),
    words: about?.words,
    authors: merge(s.authors, mine.authors),
    less: s.less,
    prefs: s.prefs,
    profile: mem?.profile,
    peers,
    alike,
    me: user?.id ?? null,
  };
  const order = rankFeed(cands, signals, { now: Date.now(), seed, why });
  const page = await feedByIds(order.slice(offset, offset + PAGE));
  const items = await annotate(page.map((r) => toFeedPost(r, locale)), why, locale);
  return { items, more: order.length > offset + PAGE, ...extra };
}
