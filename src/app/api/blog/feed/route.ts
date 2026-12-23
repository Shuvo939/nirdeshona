import { NextResponse } from "next/server";

import { memo } from "@/lib/memo";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { feedByIds, feedCandidates, feedPosts, toFeedPost, viewerSignals } from "@/lib/blog/feed";
import { rankFeed, type RankSignals } from "@/lib/blog/rank";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { getCategory, getSection } from "@/lib/content/queries";
import { roleAtLeast } from "@/lib/auth/session";
import { feedKindOf, mixedByIds, mixedOrder, type MixedItem } from "@/lib/feed/mixed";
import { learned, peerItems, topicChoices, topicNames } from "@/lib/feed/learn";
import { isThin, type Why } from "@/lib/feed/learn-rules";
import { autoTopics } from "@/lib/feed/auto-topics";
import { topicVocab } from "@/lib/feed/topics";
import { getDict } from "@/lib/i18n/dict";
import type { Locale } from "@/lib/i18n/config";

const PAGE = 10;
const Query = z.object({
  locale: z.enum(["bn", "en"]),
  sort: z.enum(["latest", "popular"]).default("latest"),
  cat: z.string().max(80).optional(),
  offset: z.coerce.number().int().min(0).max(2000).default(0),
  author: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/).optional(),
  /** The community feed: blog posts, members' posts, group posts and questions together. */
  mix: z.enum(["1"]).optional(),
});

// The blog section and a topic barely ever change: kept 5 min per isolate instead of read on every page.
async function sectionAndCat(cat?: string) {
  const section = await memo("blog:sectionRow", 5 * 60_000, () => getSection(BLOG_SECTION));
  if (!section) return null;
  const found = cat ? await memo(`blog:cat:${section.id}:${cat}`, 5 * 60_000, () => getCategory(section.id, cat)) : null;
  const categoryId = found?.isActive ? found.id : null;
  if (cat && !categoryId) return null;
  return { section, categoryId };
}

/** Public, read-only page of the blog feed (Latest and Popular tabs). */
export async function GET(req: Request) {
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { locale, sort, cat, offset, author } = q.data;
  const cache = { "Cache-Control": "public, max-age=30, s-maxage=60" };
  if (author) {
    // A member's profile: their published posts from every section, newest first.
    const rows = await feedPosts({ locale, authorId: author, sort: "latest", limit: PAGE + 1, offset });
    return NextResponse.json({ items: rows.slice(0, PAGE).map((r) => toFeedPost(r, locale)), more: rows.length > PAGE }, { headers: cache });
  }
  // The community feed's tabs come as "k:<kind>" (lib/feed/mixed.ts FEED_KINDS), not blog topics.
  const kind = q.data.mix ? feedKindOf(cat) : null;
  const sc = await sectionAndCat(kind ? undefined : cat);
  if (!sc) return NextResponse.json({ items: [], more: false });
  if (q.data.mix && (!cat || kind)) {
    // Same for everyone (no viewer state in the order); likes are filled in per viewer, so not cached.
    const user = await getSessionUser().catch(() => null);
    const order = await mixedOrder({ locale, blogSectionId: sc.section.id, sort, viewer: null, kind, follower: kind === "following" ? user?.id : null });
    const viewer = user ? { id: user.id, staff: roleAtLeast(user.role, "teacher") } : null;
    const items = await mixedByIds(order.slice(offset, offset + PAGE), viewer, locale);
    return NextResponse.json({ items, more: order.length > offset + PAGE }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const rows = await feedPosts({ locale, sectionId: sc.section.id, sort, categoryId: sc.categoryId, limit: PAGE + 1, offset });
  return NextResponse.json(
    { items: rows.slice(0, PAGE).map((r) => toFeedPost(r, locale)), more: rows.length > PAGE },
    { headers: cache },
  );
}

const id = z.uuid();
const weights = z.record(z.string().max(120), z.number().finite().min(0).max(1e13));
const Body = z.object({
  locale: z.enum(["bn", "en"]),
  cat: z.string().max(80).optional(),
  offset: z.number().int().min(0).max(2000).default(0),
  seed: z.string().regex(/^[a-z0-9]{1,16}$/),
  mix: z.boolean().optional(),
  signals: z
    .object({
      read: weights.optional(),
      seen: weights.optional(),
      hidden: z.array(id).max(400).optional(),
      cats: weights.optional(),
      authors: weights.optional(),
      less: weights.optional(),
      prefs: z
        .object({
          more: z.array(z.string().max(120)).max(60).optional(),
          fewer: z.array(z.string().max(120)).max(60).optional(),
          muted: z.array(z.string().max(64)).max(200).optional(),
          people: z.number().min(0).max(2).optional(),
          timing: z.enum(["new", "balanced", "popular"]).optional(),
          skipRead: z.boolean().optional(),
          variety: z.enum(["low", "normal", "high"]).optional(),
        })
        .optional(),
    })
    .default({}),
});

/**
 * Each card's main topic and the reason it is in this reader's list, with topic names, so the
 * card's ⋯ can offer "not interested in <topic>" and "why am I seeing this?".
 */
async function annotate<T extends { id: string; categorySlug: string | null; thread?: MixedItem["thread"] }>(items: T[], why: Record<string, Why>, locale: Locale) {
  const qa = getDict(locale).social.qa;
  // A post's main topic: its blog topic or group; otherwise the subject (or level) found in its words —
  // never all of Q&A, so "not interested" turns off just that subject.
  const vocab = await topicVocab().catch(() => []);
  const found = new Map(items.filter((i) => !i.categorySlug && i.thread).map((i) => [i.id, autoTopics(i.thread!.body, vocab, i.thread!.title ?? "")]));
  const topicOf = (i: T) => i.categorySlug ?? found.get(i.id)?.find((k) => k.startsWith("sub:")) ?? found.get(i.id)?.[0] ?? null;
  const keys = [...new Set(items.flatMap((i) => [topicOf(i), why[i.id]?.topic].filter((x): x is string => !!x)))];
  const names = keys.length ? await topicNames(keys, locale, qa).catch(() => ({}) as Record<string, string>) : {};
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

/**
 * "For you": ranks the feed for this reader from the history their browser sends, plus their
 * reactions, saves and comments when signed in. Personal, so never cached.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 60_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const b = Body.safeParse(json);
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { locale, cat, offset, seed } = b.data;
  const kind = b.data.mix ? feedKindOf(cat) : null;
  const sc = await sectionAndCat(kind ? undefined : cat);
  if (!sc) return NextResponse.json({ items: [], more: false }, { headers: { "Cache-Control": "private, no-store" } });

  const user = await getSessionUser().catch(() => null);
  const why: Record<string, Why> = {};
  // A new member (or one with almost no history) gets a few topics to pick from on the first page.
  const start = async () => {
    if (!user || offset > 0) return {};
    const mem = await learned(user.id).catch(() => null);
    if (mem && !isThin(mem.profile)) return {};
    return { thin: true, choices: await topicChoices(locale, sc.section.id, user.id).catch(() => []) };
  };
  if (b.data.mix && (!cat || kind)) {
    const [order, extra] = await Promise.all([
      mixedOrder({ locale, blogSectionId: sc.section.id, sort: "foryou", viewer: user ? { id: user.id } : null, signals: b.data.signals, seed, kind, follower: user?.id ?? null, why }),
      start(),
    ]);
    const viewer = user ? { id: user.id, staff: roleAtLeast(user.role, "teacher") } : null;
    const items = await annotate(await mixedByIds(order.slice(offset, offset + PAGE), viewer, locale), why, locale);
    return NextResponse.json({ items, more: order.length > offset + PAGE, ...extra }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const [cands, mine, mem, peers, extra] = await Promise.all([
    feedCandidates(locale, sc.section.id, sc.categoryId),
    user ? viewerSignals(user.id, sc.section.id).catch((): RankSignals => ({})) : Promise.resolve({} as RankSignals),
    user ? learned(user.id).catch(() => null) : Promise.resolve(null),
    user ? peerItems(user.id).catch(() => ({}) as Record<string, number>) : Promise.resolve({} as Record<string, number>),
    start(),
  ]);
  const s = b.data.signals;
  const signals: RankSignals = {
    read: merge(merge(s.read, mine.read), mem?.state.read),
    seen: merge(s.seen, mem?.state.seen),
    hidden: [...(s.hidden ?? []), ...(mem?.state.hidden ?? [])],
    cats: merge(s.cats, mine.cats),
    authors: merge(s.authors, mine.authors),
    less: s.less,
    prefs: s.prefs,
    profile: mem?.profile,
    peers,
    me: user?.id ?? null,
  };
  const order = rankFeed(cands, signals, { now: Date.now(), seed, why });
  const page = await feedByIds(order.slice(offset, offset + PAGE));
  const items = await annotate(page.map((r) => toFeedPost(r, locale)), why, locale);
  return NextResponse.json({ items, more: order.length > offset + PAGE, ...extra }, { headers: { "Cache-Control": "private, no-store" } });
}
