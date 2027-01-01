import "server-only";

import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";

import { isMergedSection, MERGED_SECTIONS, SECTION_SLUGS, site } from "@/config/site";
import { kitContent } from "@/lib/course-kit/all";
import { writtenUnits } from "@/lib/course-kit/content";
import { isKitId, type KitId } from "@/lib/course-kit/kit";
import { db } from "@/lib/db";
import { articles, categories, circulars, courses, exams, helpArticles, sections } from "@/lib/db/schema";
import { DOC_SECTIONS, pagesOf } from "@/lib/docs";
import { noticeSitemap } from "@/lib/notices";
import { authorAddresses, quoteAddresses, quoteTopics, shownQuotes } from "@/lib/quotes/queries";
import { surveySitemap } from "@/lib/surveys";
import { letterPath, LETTERS } from "@/lib/tools/letters";
import { STUDIO_SLUGS, studioPath, taskPath, tasksOf } from "@/lib/tools/studios";
import { absoluteUrl } from "@/lib/utils";
import { listOpenOpenings } from "@/lib/work";

import type { SiteEntry } from "./xml";

/*
 * What search engines are told to read, in parts: /sitemap.xml names the files, /sitemap/<group>-<n>.xml are they. A file may hold
 * 50,000 addresses; ours hold fewer, and a group that grows gets a second file by itself. A new kind of public page is a line here.
 */
export const PER_FILE = 20_000;
type Group = { /** Rows, when there can be more than one file of them. */ rows?: () => Promise<number>; load: (offset: number, limit: number) => Promise<SiteEntry[]> };

const base = site.url;
const LANGS = ["bn", "en"] as const;
/** The same page in both languages. */
const both = (path: string, more: Omit<SiteEntry, "url"> = {}): SiteEntry[] => LANGS.map((l) => ({ url: `${base}/${l}${path}`, ...more }));

/** Every page of a course whose lessons are the site's own (lib/course-kit), from the course itself: a new course needs no line here. */
async function kitPages(id: KitId): Promise<string[]> {
  const c = await kitContent(id);
  const inside = ["", "/plan", "/lab", `/${c.maker.path}`, ...(c.labs?.map((x) => x.id) ?? c.homeLabs).map((x) => `/lab/${x}`), ...(c.sets || c.kit.bank ? ["/tests"] : []), ...writtenUnits(c).flatMap((u) => [`/${u.slug}`, `/${u.slug}/test`, ...u.lessons.map((l) => `/${u.slug}/${l.slug}`)]), ...(c.challenges.length ? ["/challenges", ...c.challenges.map((x) => `/challenges/${x.key}`)] : [])];
  return [...new Set(inside)].map((p) => `${c.kit.path}${p}`);
}

async function mainPages(): Promise<SiteEntry[]> {
  return LANGS.flatMap((l): SiteEntry[] => [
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
    { url: `${base}/${l}/progress`, changeFrequency: "weekly" as const },
    ...DOC_SECTIONS.filter((s) => !s.team).flatMap((s) => pagesOf(l, s.id).map((p) => ({ url: `${base}/${l}/docs/${s.id}/${p.slug}`, lastModified: p.updated, changeFrequency: "monthly" as const }))),
  ]);
}

/** Blog posts, each naming its version in the other language. */
async function blog(offset: number, limit: number): Promise<SiteEntry[]> {
  const post = sql<string>`coalesce(${articles.postId}, ${articles.translationOf}, ${articles.id})`;
  const rows = await db
    .select({ post, locale: articles.locale, slug: articles.slug, updatedAt: articles.updatedAt, section: sections.slug, category: categories.slug })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(eq(articles.status, "published"))
    // Versions of one post stand side by side, so they are in the same file (but for the pair a cut falls between).
    .orderBy(post, asc(articles.id))
    .offset(offset)
    .limit(limit);
  const url = (r: (typeof rows)[number]) => absoluteUrl(r.locale, `/${r.section}/${r.category ?? "general"}/${encodeURIComponent(r.slug)}`);
  const groups = new Map<string, Record<string, string>>();
  for (const r of rows) {
    const g = groups.get(r.post) ?? {};
    g[r.locale] ??= url(r);
    groups.set(r.post, g);
  }
  return rows.map((r) => {
    const languages = groups.get(r.post)!;
    return { url: url(r), lastModified: r.updatedAt, ...(Object.keys(languages).length > 1 ? { languages } : {}) };
  });
}

/** Course pages, and every page inside a course of the kit. */
async function coursePages(): Promise<SiteEntry[]> {
  const rows = await db.select({ builtin: courses.builtin, slug: courses.slug, locale: courses.locale, updatedAt: courses.updatedAt }).from(courses).where(eq(courses.status, "published"));
  const out: SiteEntry[] = rows.map((r) => ({ url: `${base}/${r.locale}/courses/${r.slug}`, lastModified: r.updatedAt }));
  for (const r of rows) if (r.builtin && isKitId(r.builtin)) for (const p of await kitPages(r.builtin)) out.push(...both(p, { changeFrequency: "monthly" }));
  return out;
}

const more = async (): Promise<SiteEntry[]> => {
  const [circ, exs, helps, notices, openings, surveys] = await Promise.all([
    db.select({ slug: circulars.slug, updatedAt: circulars.updatedAt }).from(circulars).where(eq(circulars.status, "published")).limit(5000),
    db.select({ slug: exams.slug, locale: exams.locale }).from(exams).where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode))).limit(5000),
    db.select({ slug: helpArticles.slug, locale: helpArticles.locale, updatedAt: helpArticles.updatedAt }).from(helpArticles).where(eq(helpArticles.status, "published")).limit(2000),
    noticeSitemap(),
    listOpenOpenings(),
    surveySitemap(),
  ]);
  return [
    ...circ.flatMap((r) => both(`/circulars/${r.slug}`, { lastModified: r.updatedAt })),
    ...exs.map((r) => ({ url: `${base}/${r.locale}/exams/${r.slug}` })),
    ...helps.map((r) => ({ url: `${base}/${r.locale}/help/${r.slug}`, lastModified: r.updatedAt })),
    ...notices.flatMap((r) => both(`/notices/${r.slug}`, { lastModified: r.updatedAt })),
    ...openings.flatMap((r) => both(`/work-with-us/${r.slug}`)),
    ...surveys.flatMap((r) => both(`/surveys/${r.slug}`, { lastModified: r.updatedAt })),
  ];
};

const GROUPS: Record<string, Group> = {
  pages: { load: mainPages },
  // Courses are read whole, then cut: their pages come from files, not from rows.
  courses: { rows: async () => (await coursePages()).length, load: async (offset, limit) => (await coursePages()).slice(offset, offset + limit) },
  blog: { rows: async () => (await db.select({ n: count() }).from(articles).where(eq(articles.status, "published")))[0].n, load: blog },
  // A quote opens in both languages; search engines get the one it is written in.
  quotes: { rows: shownQuotes, load: async (offset, limit) => (await quoteAddresses(offset, limit)).map((r) => ({ url: `${base}/${r.locale}${r.path}`, lastModified: r.createdAt })) },
  authors: { load: async () => [...(await quoteTopics()).flatMap((s) => both(`/quotes/${s}`, { changeFrequency: "weekly" })), ...(await authorAddresses()).flatMap((r) => both(`/quotes/authors/${r.slug}`, { lastModified: r.updatedAt }))] },
  more: { load: more },
};

/** The names of all files ("blog-1"). */
export async function siteFiles(): Promise<string[]> {
  const parts = await Promise.all(Object.entries(GROUPS).map(async ([name, g]) => Array.from({ length: Math.max(1, Math.ceil(((await g.rows?.()) ?? 1) / PER_FILE)) }, (_, i) => `${name}-${i + 1}`)));
  return parts.flat();
}

/** One file; null when there is none of that name. */
export async function siteFile(name: string): Promise<SiteEntry[] | null> {
  const m = /^([a-z]+)-([1-9]\d{0,3})$/.exec(name);
  const g = m && Object.hasOwn(GROUPS, m[1]) ? GROUPS[m[1]] : null;
  if (!g || (!g.rows && m![2] !== "1")) return null;
  const rows = await g.load((Number(m![2]) - 1) * PER_FILE, PER_FILE);
  return rows.length || m![2] === "1" ? rows : null;
}
