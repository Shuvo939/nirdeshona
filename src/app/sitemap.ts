import type { MetadataRoute } from "next";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";

import { isMergedSection, MERGED_SECTIONS, SECTION_SLUGS, site } from "@/config/site";
import { db } from "@/lib/db";
import { DOC_SECTIONS, pagesOf } from "@/lib/docs";
import { CHALLENGES } from "@/lib/ict/challenges";
import { CHAPTERS } from "@/lib/ict/content";
import { LAB_LIST } from "@/lib/ict/labs";
import { TOOL_SLUGS } from "@/lib/tools/slugs";
import { articles, categories, circulars, courses, exams, forumThreads, helpArticles, sections, tutorProfiles } from "@/lib/db/schema";
import { noticeSitemap } from "@/lib/notices";
import { surveySitemap } from "@/lib/surveys";
import { listOpenOpenings } from "@/lib/work";
import { absoluteUrl } from "@/lib/utils";

// Built once an hour (and at deploy), not on every crawler hit: it can list thousands of URLs.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url;
  const pages: MetadataRoute.Sitemap = ["bn", "en"].flatMap((l) => [
    { url: `${base}/${l}`, changeFrequency: "daily" as const, priority: 1 },
    { url: `${base}/${l}/exams`, changeFrequency: "daily" as const },
    ...SECTION_SLUGS.filter((s) => !isMergedSection(s)).map((s) => ({ url: absoluteUrl(l, `/${s}`), changeFrequency: "weekly" as const })),
    ...MERGED_SECTIONS.map((s) => ({ url: absoluteUrl(l, `/blog/${s}`), changeFrequency: "weekly" as const })),
    ...["/study", "/pricing", "/community", "/community/questions", "/community/groups", "/tools", ...TOOL_SLUGS.map((t) => `/tools/${t}`)].map((p) => ({ url: `${base}/${l}${p}`, changeFrequency: "weekly" as const })),
    { url: `${base}/${l}/docs`, changeFrequency: "weekly" as const },
    ...["/courses", "/tutors", "/help"].map((p) => ({ url: `${base}/${l}${p}`, changeFrequency: "weekly" as const })),
    { url: `${base}/${l}/ict`, changeFrequency: "weekly" as const },
    ...CHAPTERS.flatMap((c) => [{ url: `${base}/${l}/ict/${c.slug}` }, { url: `${base}/${l}/ict/${c.slug}/test` }, ...c.lessons.map((x) => ({ url: `${base}/${l}/ict/${c.slug}/${x.slug}`, changeFrequency: "monthly" as const }))]),
    { url: `${base}/${l}/ict/lab` },
    ...LAB_LIST.map((x) => ({ url: `${base}/${l}/ict/lab/${x.id}` })),
    { url: `${base}/${l}/ict/code` },
    { url: `${base}/${l}/ict/challenges` },
    ...CHALLENGES.map((x) => ({ url: `${base}/${l}/ict/challenges/${x.key}` })),
    { url: `${base}/${l}/circulars`, changeFrequency: "daily" as const },
    { url: `${base}/${l}/notices`, changeFrequency: "daily" as const },
    { url: `${base}/${l}/work-with-us`, changeFrequency: "weekly" as const },
    { url: `${base}/${l}/surveys`, changeFrequency: "weekly" as const },
    ...DOC_SECTIONS.filter((s) => !s.team).flatMap((s) => pagesOf(l as "bn" | "en", s.id).map((p) => ({ url: `${base}/${l}/docs/${s.id}/${p.slug}`, lastModified: p.updated, changeFrequency: "monthly" as const }))),
  ]);
  try {
    const rows = await db
      .select({ id: articles.id, postId: articles.postId, translationOf: articles.translationOf, locale: articles.locale, slug: articles.slug, updatedAt: articles.updatedAt, section: sections.slug, category: categories.slug })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(and(eq(articles.status, "published")))
      .limit(45000);
    const url = (r: (typeof rows)[number]) => absoluteUrl(r.locale, `/${r.section}/${r.category ?? "general"}/${encodeURIComponent(r.slug)}`);
    // Versions of one post (post link, or translation_of for rows not yet backfilled) list each other.
    const groups = new Map<string, Record<string, string>>();
    for (const r of rows) {
      const key = r.postId ?? r.translationOf ?? r.id;
      const g = groups.get(key) ?? {};
      g[r.locale] ??= url(r);
      groups.set(key, g);
    }
    for (const r of rows) {
      const g = groups.get(r.postId ?? r.translationOf ?? r.id)!;
      const multi = Object.keys(g).length > 1;
      pages.push({ url: url(r), lastModified: r.updatedAt, ...(multi ? { alternates: { languages: g } } : {}) });
    }
  } catch (err) {
    // A cached sitemap without articles would hide them from search engines for an hour.
    if (process.env.NODE_ENV === "production") throw err;
  }
  try {
    const rows = await db.select({ slug: circulars.slug, updatedAt: circulars.updatedAt }).from(circulars).where(eq(circulars.status, "published")).limit(5000);
    for (const r of rows) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/circulars/${r.slug}`, lastModified: r.updatedAt });
  } catch {
    // optional
  }
  // Courses, open exams, help articles and the community's questions, each in the language it is written in.
  try {
    const [crs, exs, helps, qs, tuts] = await Promise.all([
      db.select({ slug: courses.slug, locale: courses.locale, updatedAt: courses.updatedAt }).from(courses).where(eq(courses.status, "published")).limit(5000),
      db.select({ slug: exams.slug, locale: exams.locale }).from(exams).where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode))).limit(5000),
      db.select({ slug: helpArticles.slug, locale: helpArticles.locale, updatedAt: helpArticles.updatedAt }).from(helpArticles).where(eq(helpArticles.status, "published")).limit(2000),
      db
        .select({ id: forumThreads.id, locale: forumThreads.locale, updatedAt: forumThreads.lastActivityAt })
        .from(forumThreads)
        .where(and(eq(forumThreads.kind, "question"), isNull(forumThreads.groupId), isNull(forumThreads.deletedAt), inArray(forumThreads.status, ["open", "closed"])))
        .orderBy(desc(forumThreads.lastActivityAt))
        .limit(10000),
      db.select({ code: tutorProfiles.code }).from(tutorProfiles).where(eq(tutorProfiles.status, "verified")).limit(5000),
    ]);
    for (const r of crs) pages.push({ url: `${base}/${r.locale}/courses/${r.slug}`, lastModified: r.updatedAt });
    for (const r of exs) pages.push({ url: `${base}/${r.locale}/exams/${r.slug}` });
    for (const r of helps) pages.push({ url: `${base}/${r.locale}/help/${r.slug}`, lastModified: r.updatedAt });
    for (const r of qs) pages.push({ url: `${base}/${r.locale}/community/questions/${r.id}`, lastModified: r.updatedAt });
    for (const r of tuts) pages.push({ url: `${base}/bn/tutors/${r.code}` });
  } catch {
    // optional
  }
  try {
    for (const r of await noticeSitemap()) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/notices/${r.slug}`, lastModified: r.updatedAt });
  } catch {
    // optional
  }
  try {
    for (const r of await listOpenOpenings()) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/work-with-us/${r.slug}` });
  } catch {
    // optional
  }
  try {
    for (const r of await surveySitemap()) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/surveys/${r.slug}`, lastModified: r.updatedAt });
  } catch {
    // optional
  }
  return pages;
}
