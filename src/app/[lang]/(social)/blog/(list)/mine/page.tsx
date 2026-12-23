import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { BlogHome } from "@/components/blog/blog-home";
import { getSessionUser } from "@/lib/auth/session";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { isLocale, pick } from "@/lib/i18n/config";

/*
 * The blog for a signed-in member: src/proxy.ts rewrites /bn/blog here (the address stays), so their
 * own "for you" order is in the first paint. Guests get the cached page at /bn/blog.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/mine">): Promise<Metadata> {
  const { lang } = await params;
  const section = await getSection(BLOG_SECTION);
  const locale = isLocale(lang) ? lang : "bn";
  return { title: section ? pick(section, "name", locale) : undefined, robots: { index: false }, alternates: { canonical: `/${lang}/blog` } };
}

export default async function MyBlogPage({ params }: PageProps<"/[lang]/blog/mine">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [section, viewer] = await Promise.all([getSection(BLOG_SECTION), getSessionUser().catch(() => null)]);
  if (!section || !section.isActive) notFound();
  const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
  return (
    <>
      <h1 className="sr-only">{pick(section, "name", lang)}</h1>
      <BlogHome locale={lang} sectionId={section.id} categories={categories} counts={counts} viewer={viewer} />
    </>
  );
}
