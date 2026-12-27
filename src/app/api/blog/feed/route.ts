import { NextResponse } from "next/server";

import { forYouPage, sectionAndCat } from "@/lib/blog/for-you";

import { z } from "zod";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { feedPosts, toFeedPost } from "@/lib/blog/feed";
import { ACTIVITY_KINDS } from "@/lib/feed/activity-rules";
import { feedKindOf, mixedByIds, mixedOrder } from "@/lib/feed/mixed";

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
  /** The page of the list (activity cards go by it) and the kinds of cards the reader wants fewer of. */
  page: z.number().int().min(0).max(200).optional(),
  off: z.array(z.enum(ACTIVITY_KINDS)).max(ACTIVITY_KINDS.length).optional(),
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
          off: z.array(z.string().max(20)).max(20).optional(),
          muted: z.array(z.string().max(64)).max(200).optional(),
          people: z.number().min(0).max(2).optional(),
          timing: z.enum(["new", "balanced", "popular"]).optional(),
          learn: z.boolean().optional(),
          skipRead: z.boolean().optional(),
          variety: z.enum(["low", "normal", "high"]).optional(),
        })
        .optional(),
    })
    .default({}),
});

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
  const user = await getSessionUser().catch(() => null);
  const page = await forYouPage(b.data, user);
  return NextResponse.json(page, { headers: { "Cache-Control": "private, no-store" } });
}
