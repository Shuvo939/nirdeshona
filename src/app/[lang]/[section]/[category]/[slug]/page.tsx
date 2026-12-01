import type { Metadata } from "next";
import { after } from "next/server";
import { notFound, permanentRedirect } from "next/navigation";
import { Info } from "lucide-react";

import { Markdown } from "@/components/content/markdown";
import { PageHero } from "@/components/ui/page-hero";
import { isSectionSlug } from "@/config/site";
import { countView, getArticle, getSection } from "@/lib/content/queries";
import { formatDate, formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

async function load(lang: string, section: string, slug: string) {
  if (!isLocale(lang) || !isSectionSlug(section)) notFound();
  const row = await getArticle(lang, decodeURIComponent(slug));
  if (!row) notFound();
  return { locale: lang as Locale, ...row };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]/[category]/[slug]">): Promise<Metadata> {
  const { lang, section, slug } = await params;
  const { article, locale, sectionSlug, categorySlug } = await load(lang, section, slug);
  const cover = publicUrl(article.coverKey);
  return {
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt ?? undefined,
    alternates: { canonical: `/${locale}/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}` },
    openGraph: { type: "article", publishedTime: article.publishedAt?.toISOString(), images: cover ? [cover] : undefined },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/[section]/[category]/[slug]">) {
  const { lang, section: s, category: c, slug } = await params;
  const { locale, article, authorName, sectionSlug, categorySlug } = await load(lang, s, slug);
  // One canonical URL per article.
  if (s !== sectionSlug || c !== (categorySlug ?? "general")) permanentRedirect(href(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`));

  const t = getDict(locale);
  const section = await getSection(sectionSlug);
  const sectionName = section ? pick(section, "name", locale) : sectionSlug;
  const disclaimer = sectionSlug === "legal" ? t.article.disclaimerLegal : sectionSlug === "health" ? t.article.disclaimerHealth : null;
  const cover = publicUrl(article.coverKey);
  after(() => countView(article.id));

  return (
    <article>
      <PageHero title={article.title} text={article.excerpt} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: sectionName, href: href(locale, `/${sectionSlug}`) }]}>
        <p className="mt-4 text-sm text-white/70">
          {authorName && <span>{authorName} · </span>}
          {article.publishedAt && <span>{formatDate(article.publishedAt, locale)} · </span>}
          {formatNumber(article.readingMinutes, locale)} {t.section.minutes}
        </p>
      </PageHero>
      <div className="mx-auto max-w-3xl px-4 py-10">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="mb-8 w-full rounded-3xl object-cover" />
        )}
        {disclaimer && (
          <p className="mb-6 flex gap-2 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm text-brand-deep">
            <Info className="mt-0.5 size-4 shrink-0" /> {disclaimer}
          </p>
        )}
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <Markdown className="prose-nd">{article.body}</Markdown>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          {t.article.updated}: {formatDate(article.updatedAt, locale)}
        </p>
      </div>
    </article>
  );
}
