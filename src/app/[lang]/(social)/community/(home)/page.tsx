import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { ScopeSearch } from "@/components/social/scope-search";
import { BlogHome } from "@/components/blog/blog-home";
import { BLOG_SECTION } from "@/lib/blog/rules";

import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/community">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.social.name, description: t.social.tagline, alternates: { canonical: `/${lang}/community`, languages: { bn: "/bn/community", en: "/en/community" } } };
}

/** The community home: one feed with the composer to ask, write or post in a group. */
export default async function CommunityPage({ params }: PageProps<"/[lang]/community">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const section = await getSection(BLOG_SECTION);
  if (!section) notFound();
  const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
  const extra = (
    <>
      <AdSlot slot="feed-inline" />
    </>
  );
  return (
    <>
      <h1 className="sr-only">{t.social.name}</h1>
      <BlogHome locale={lang} sectionId={section.id} categories={categories} counts={counts} community extra={extra} search={<ScopeSearch locale={lang} scope="posts" label={t.groups.searchPosts} />} />
    </>
  );
}
