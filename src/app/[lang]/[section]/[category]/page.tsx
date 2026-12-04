import type { Metadata } from "next";
import { FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/content/article-card";
import { DocumentList, QuoteList } from "@/components/content/lists";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { Icon } from "@/components/ui/icon";
import { Eyebrow, HeroStats, PageHero } from "@/components/ui/page-hero";
import { isSectionSlug } from "@/config/site";
import { categoryCounts, getCategories, getCategory, getSection, listArticles, listOtherLanguage } from "@/lib/content/queries";
import { formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

// Cached (ISR): rendered on first visit, rebuilt in the background every 10 minutes or on edits.
export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

async function load(lang: string, sectionSlug: string, categorySlug: string) {
  if (!isLocale(lang) || !isSectionSlug(sectionSlug)) notFound();
  const section = await getSection(sectionSlug);
  if (!section) notFound();
  const category = await getCategory(section.id, categorySlug);
  if (!category || !category.isActive) notFound();
  return { locale: lang as Locale, section, category };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]/[category]">): Promise<Metadata> {
  const { lang, section, category } = await params;
  const d = await load(lang, section, category);
  return {
    title: `${pick(d.category, "name", d.locale)} · ${pick(d.section, "name", d.locale)}`,
    description: pick(d.category, "description", d.locale) || pick(d.section, "tagline", d.locale) || undefined,
    alternates: { canonical: `/${d.locale}/${section}/${category}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[section]/[category]">) {
  const { lang, section: s, category: c } = await params;
  const { locale, section, category } = await load(lang, s, c);
  const t = getDict(locale);
  const sectionName = pick(section, "name", locale);
  const name = pick(category, "name", locale);
  const [siblings, counts, articles, others] = await Promise.all([
    getCategories(section.id),
    categoryCounts(section.id, section.kind, locale),
    section.kind === "knowledge" ? listArticles({ locale, sectionId: section.id, categoryId: category.id, limit: 30 }) : Promise.resolve([]),
    section.kind === "knowledge" ? listOtherLanguage({ locale, sectionId: section.id, categoryId: category.id, limit: 12 }) : Promise.resolve([]),
  ]);
  const unit = section.kind === "resource" ? t.section.docUnit : section.kind === "quotes" ? t.section.quoteUnit : t.section.articleUnit;

  return (
    <>
      <PageHero
        title={name}
        text={pick(category, "description", locale) || pick(section, "tagline", locale)}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: sectionName, href: href(locale, `/${s}`) }, { label: name }]}
        eyebrow={
          <Eyebrow>
            <Icon name={section.icon} section={s} className="size-3.5" /> {sectionName}
          </Eyebrow>
        }
        aside={<IconArt icon={section.icon} section={s} />}
      >
        <HeroStats items={[{ icon: <FileText className="size-4" />, label: `${formatNumber(counts.get(category.id) ?? 0, locale)} ${unit}` }]} />
      </PageHero>

      <div className="mx-auto max-w-6xl px-4">
        {siblings.length > 1 && (
          <nav aria-label={t.section.categories} className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={href(locale, `/${s}`)} className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-soft hover:border-primary/40">
              {t.section.allIn}
            </Link>
            {siblings.map((x) => (
              <Link
                key={x.id}
                href={href(locale, `/${s}/${x.slug}`)}
                aria-current={x.id === category.id ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm font-medium shadow-soft transition",
                  x.id === category.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40 hover:text-primary",
                )}
              >
                {pick(x, "name", locale)}
              </Link>
            ))}
          </nav>
        )}

        {section.kind === "resource" ? (
          <DocumentList locale={locale} categoryId={category.id} />
        ) : section.kind === "quotes" ? (
          <QuoteList locale={locale} categoryId={category.id} />
        ) : articles.length === 0 && others.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={t.section.empty} />
        ) : (
          <>
            {articles.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {articles.map((a) => (
                  <ArticleCard key={a.id} a={a} locale={locale} />
                ))}
              </div>
            )}
            {others.length > 0 && (
              <section className={articles.length > 0 ? "mt-12" : undefined}>
                <h2 className="text-2xl text-brand-deep">{t.section.otherLanguage}</h2>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">{t.section.otherLanguageText}</p>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((a) => (
                    <ArticleCard key={a.id} a={a} locale={locale} contentLocale={locale === "bn" ? "en" : "bn"} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
