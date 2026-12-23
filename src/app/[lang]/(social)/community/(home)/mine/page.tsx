import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { BlogHome } from "@/components/blog/blog-home";
import { getSessionUser } from "@/lib/auth/session";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/*
 * The community home for a signed-in member: src/proxy.ts rewrites /bn/community here (the address
 * stays). Rendered per request with the member's own order, so nothing reshuffles after load.
 * Guests get the cached page at /bn/community.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/community/mine">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.social.name, description: t.social.tagline, robots: { index: false }, alternates: { canonical: `/${lang}/community` } };
}

export default async function MyCommunityPage({ params }: PageProps<"/[lang]/community/mine">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const [section, viewer] = await Promise.all([getSection(BLOG_SECTION), getSessionUser().catch(() => null)]);
  if (!section) notFound();
  const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
  return (
    <>
      <h1 className="sr-only">{t.social.name}</h1>
      <BlogHome locale={lang} sectionId={section.id} categories={categories} counts={counts} community viewer={viewer} extra={<AdSlot slot="feed-inline" />} />
    </>
  );
}
