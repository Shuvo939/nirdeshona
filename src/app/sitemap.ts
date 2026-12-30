import type { MetadataRoute } from "next";
import { and, eq, inArray, isNull } from "drizzle-orm";

import { isMergedSection, MERGED_SECTIONS, SECTION_SLUGS, site } from "@/config/site";
import { db } from "@/lib/db";
import { kitContent } from "@/lib/course-kit/all";
import { writtenUnits } from "@/lib/course-kit/content";
import { isKitId, type KitId } from "@/lib/course-kit/kit";
import { DOC_SECTIONS, pagesOf } from "@/lib/docs";
import { CHALLENGES } from "@/lib/ict/challenges";
import { LAB_LIST } from "@/lib/ict/labs";
import { letterPath, LETTERS } from "@/lib/tools/letters";
import { STUDIO_SLUGS, studioPath, taskPath, tasksOf } from "@/lib/tools/studios";
import { articles, categories, circulars, courses, exams, helpArticles, sections } from "@/lib/db/schema";
import { authorAddresses, quoteAddresses } from "@/lib/quotes/queries";
import { noticeSitemap } from "@/lib/notices";
import { surveySitemap } from "@/lib/surveys";
import { listOpenOpenings } from "@/lib/work";
import { absoluteUrl } from "@/lib/utils";

// Built once an hour (and at deploy), not on every crawler hit: it can list thousands of URLs.
export const revalidate = 3600;

/** Pages a course has beside its own list of units, lessons and labs. */
const EXTRA: Partial<Record<KitId, string[]>> = { ict: [...LAB_LIST.map((x) => `/lab/${x.id}`), "/challenges", ...CHALLENGES.map((x) => `/challenges/${x.key}`)] };

/** Every page of a course whose lessons are the site's own (lib/course-kit), from the course itself: a new course needs no line here. */
async function kitPages(id: KitId): Promise<string[]> {
  const c = await kitContent(id);
  const inside = ["", "/lab", `/${c.maker.path}`, ...c.homeLabs.map((x) => `/lab/${x}`), ...(c.sets ? ["/tests"] : []), ...writtenUnits(c).flatMap((u) => [`/${u.slug}`, `/${u.slug}/test`, ...u.lessons.map((l) => `/${u.slug}/${l.slug}`)]), ...(EXTRA[id] ?? [])];
  return [...new Set(inside)].map((p) => `${c.kit.path}${p}`);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url;
  const pages: MetadataRoute.Sitemap = ["bn", "en"].flatMap((l) => [
    { url: `${base}/${l}`, changeFrequency: "daily" as const, priority: 1 },
    { url: `${base}/${l}/exams`, changeFrequency: "daily" as const },
    ...SECTION_SLUGS.filter((s) => !isMergedSection(s)).map((s) => ({ url: absoluteUrl(l, `/${s}`), changeFrequency: "weekly" as const })),
    ...MERGED_SECTIONS.map((s) => ({ url: absoluteUrl(l, `/blog/${s}`), changeFrequency: "weekly" as const })),
    ...["/study", "/pricing", "/community", "/community/groups", "/quotes/all", "/quotes/authors", "/tools", ...STUDIO_SLUGS.filter((s) => tasksOf(s).length > 1).map(studioPath), ...STUDIO_SLUGS.flatMap((s) => tasksOf(s).map((t) => taskPath(t.id))), ...LETTERS.map((x) => letterPath(x.key))].map((p) => ({ url: `${base}/${l}${p}`, changeFrequency: "weekly" as const })),
    { url: `${base}/${l}/docs`, changeFrequency: "weekly" as const },
    ...["/courses", "/help"].map((p) => ({ url: `${base}/${l}${p}`, changeFrequency: "weekly" as const })),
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
  // Courses, open exams and help articles, each in the language it is written in.
  try {
    const [crs, exs, helps] = await Promise.all([
      db.select({ builtin: courses.builtin, slug: courses.slug, locale: courses.locale, updatedAt: courses.updatedAt }).from(courses).where(eq(courses.status, "published")).limit(5000),
      db.select({ slug: exams.slug, locale: exams.locale }).from(exams).where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode))).limit(5000),
      db.select({ slug: helpArticles.slug, locale: helpArticles.locale, updatedAt: helpArticles.updatedAt }).from(helpArticles).where(eq(helpArticles.status, "published")).limit(2000),
    ]);
    for (const r of crs) pages.push({ url: `${base}/${r.locale}/courses/${r.slug}`, lastModified: r.updatedAt });
    for (const r of crs) if (r.builtin && isKitId(r.builtin)) for (const p of await kitPages(r.builtin)) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}${p}`, changeFrequency: "monthly" });
    for (const r of exs) pages.push({ url: `${base}/${r.locale}/exams/${r.slug}` });
    for (const r of helps) pages.push({ url: `${base}/${r.locale}/help/${r.slug}`, lastModified: r.updatedAt });
  } catch {
    // optional
  }
  try {
    for (const r of await authorAddresses()) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/quotes/authors/${r.slug}`, lastModified: r.updatedAt });
    const q = await quoteAddresses();
    for (const s of q.topics) for (const l of ["bn", "en"]) pages.push({ url: `${base}/${l}/quotes/${s}`, changeFrequency: "weekly" });
    // A quote opens in both languages; search engines get the one it is written in.
    for (const r of q.quotes) pages.push({ url: `${base}/${r.locale}${r.path}`, lastModified: r.createdAt });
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
