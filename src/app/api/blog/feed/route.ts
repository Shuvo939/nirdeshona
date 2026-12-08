import { NextResponse } from "next/server";
import { z } from "zod";

import { feedPosts, toFeedPost } from "@/lib/blog/feed";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { getCategories, getSection } from "@/lib/content/queries";

const PAGE = 10;
const Query = z.object({
  locale: z.enum(["bn", "en"]),
  sort: z.enum(["latest", "popular"]).default("latest"),
  cat: z.string().max(80).optional(),
  offset: z.coerce.number().int().min(0).max(2000).default(0),
});

/** Public, read-only page of the blog feed (tabs, topic filter and "more" on the blog page). */
export async function GET(req: Request) {
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { locale, sort, cat, offset } = q.data;
  const section = await getSection(BLOG_SECTION);
  if (!section) return NextResponse.json({ items: [], more: false });
  const categoryId = cat ? ((await getCategories(section.id)).find((c) => c.slug === cat)?.id ?? null) : null;
  if (cat && !categoryId) return NextResponse.json({ items: [], more: false });
  const rows = await feedPosts({ locale, sectionId: section.id, sort, categoryId, limit: PAGE + 1, offset });
  return NextResponse.json(
    { items: rows.slice(0, PAGE).map((r) => toFeedPost(r, locale)), more: rows.length > PAGE },
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } },
  );
}
