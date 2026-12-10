import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

import { duplicateTitles, seoIssues, titleKey, type SeoIssue } from "./audit";

export type SeoRow = {
  id: string;
  locale: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  excerpt: string | null;
  path: string;
  views: number;
  words: number;
  issues: SeoIssue[];
};

/** Every published post with its SEO issues, most-read first (fixing those helps most). */
export async function seoReport(): Promise<SeoRow[]> {
  const rows = [
    ...(await db.execute(sql`
      select a.id, a.locale, a.title, a.seo_title, a.seo_description, a.excerpt, a.cover_key, a.slug, a.views,
             s.slug as section, coalesce(c.slug, 'general') as category,
             coalesce(array_length(regexp_split_to_array(nullif(trim(a.body), ''), '[[:space:]]+'), 1), 0)::int as words
      from articles a
      join sections s on s.id = a.section_id
      left join categories c on c.id = a.category_id
      where a.status = 'published' and a.trashed_at is null
      order by a.views desc, a.published_at desc
      limit 2000`)),
  ] as {
    id: string; locale: string; title: string; seo_title: string | null; seo_description: string | null; excerpt: string | null;
    cover_key: string | null; slug: string; views: number; section: string; category: string; words: number;
  }[];
  const dup = duplicateTitles(rows.map((r) => ({ locale: r.locale, title: r.title, seoTitle: r.seo_title })));
  return rows.map((r) => {
    const a = { title: r.title, seoTitle: r.seo_title, seoDescription: r.seo_description, excerpt: r.excerpt, coverKey: r.cover_key, words: r.words };
    return {
      id: r.id,
      locale: r.locale,
      title: r.title,
      seoTitle: r.seo_title,
      seoDescription: r.seo_description,
      excerpt: r.excerpt,
      path: `/${r.locale}/${r.section}/${r.category}/${encodeURIComponent(r.slug)}`,
      views: r.views,
      words: r.words,
      issues: seoIssues(a, dup.has(titleKey({ locale: r.locale, title: r.title, seoTitle: r.seo_title }))),
    };
  });
}
