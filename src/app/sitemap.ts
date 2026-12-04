import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";

import { SECTION_SLUGS, site } from "@/config/site";
import { db } from "@/lib/db";
import { articles, categories, sections } from "@/lib/db/schema";

// Built once an hour (and at deploy), not on every crawler hit: it can list thousands of URLs.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url;
  const pages: MetadataRoute.Sitemap = ["bn", "en"].flatMap((l) => [
    { url: `${base}/${l}`, changeFrequency: "daily" as const, priority: 1 },
    { url: `${base}/${l}/exams`, changeFrequency: "daily" as const },
    ...SECTION_SLUGS.map((s) => ({ url: `${base}/${l}/${s}`, changeFrequency: "weekly" as const })),
  ]);
  try {
    const rows = await db
      .select({ locale: articles.locale, slug: articles.slug, updatedAt: articles.updatedAt, section: sections.slug, category: categories.slug })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(and(eq(articles.status, "published")))
      .limit(45000);
    for (const r of rows) {
      pages.push({ url: `${base}/${r.locale}/${r.section}/${r.category ?? "general"}/${encodeURIComponent(r.slug)}`, lastModified: r.updatedAt });
    }
  } catch (err) {
    // A cached sitemap without articles would hide them from search engines for an hour.
    if (process.env.NODE_ENV === "production") throw err;
  }
  return pages;
}
