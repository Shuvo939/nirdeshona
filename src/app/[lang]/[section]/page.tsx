import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, ClipboardCheck, FileText, Layers, PenLine, Rss } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/content/article-card";
import { DocumentList, QuoteList } from "@/components/content/lists";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { Icon } from "@/components/ui/icon";
import { Eyebrow, HeroStats, PageHero } from "@/components/ui/page-hero";
import { isSectionSlug, mainNav } from "@/config/site";
import { categoryCounts, getCategories, getSection, inReviewCount, listArticles } from "@/lib/content/queries";
import { formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

// Cached (ISR): rendered on first visit, rebuilt in the background every 10 minutes or on edits.
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

async function load(lang: string, slug: string) {
  if (!isLocale(lang) || !isSectionSlug(slug)) notFound();
  const section = await getSection(slug);
  if (!section || !section.isActive) notFound();
  return { locale: lang as Locale, section };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]">): Promise<Metadata> {
  const { lang, section: slug } = await params;
  const { locale, section } = await load(lang, slug);
  return {
    title: pick(section, "name", locale),
    description: pick(section, "tagline", locale),
    alternates: {
      canonical: `/${locale}/${slug}`,
      ...(slug === "blog" ? { types: { "application/rss+xml": [{ url: `/${locale}/rss.xml`, title: `${pick(section, "name", locale)} · RSS` }] } } : {}),
    },
  };
}

export default async function SectionPage({ params }: PageProps<"/[lang]/[section]">) {
  const { lang, section: slug } = await params;
  const { locale, section } = await load(lang, slug);
  const t = getDict(locale);
  const [categories, counts, articles, pending] = await Promise.all([
    getCategories(section.id),
    categoryCounts(section.id, section.kind, locale),
    section.kind === "knowledge" ? listArticles({ locale, sectionId: section.id, limit: 13 }) : Promise.resolve([]),
    section.kind === "knowledge" ? inReviewCount(section.id) : Promise.resolve(0),
  ]);
  const name = pick(section, "name", locale);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const unit = section.kind === "resource" ? t.section.docUnit : section.kind === "quotes" ? t.section.quoteUnit : t.section.articleUnit;
  const [featured, ...rest] = articles;

  return (
    <>
      <PageHero
        title={name}
        text={pick(section, "tagline", locale)}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: name }]}
        eyebrow={
          <Eyebrow>
            <Icon name={section.icon} section={slug} className="size-3.5" /> {t.brand}
          </Eyebrow>
        }
        aside={<IconArt icon={section.icon} section={slug} />}
      >
        <HeroStats
          items={[
            { icon: <Layers className="size-4" />, label: `${formatNumber(categories.length, locale)} ${t.section.topicUnit}` },
            { icon: <FileText className="size-4" />, label: `${formatNumber(total, locale)} ${unit}` },
          ]}
        />
      </PageHero>

      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4">
        {categories.length > 0 && (
          <section>
            <h2 className="mb-4 text-2xl text-brand-deep">{t.section.categories}</h2>
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => {
                const n = counts.get(c.id) ?? 0;
                const desc = pick(c, "description", locale);
                return (
                  <Link
                    key={c.id}
                    href={href(locale, `/${slug}/${c.slug}`)}
                    className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-float"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon name={section.icon} section={slug} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug group-hover:text-primary">{pick(c, "name", locale)}</span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">{desc || `${formatNumber(n, locale)} ${unit}`}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-primary" />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {section.kind === "resource" ? (
          <DocumentList locale={locale} />
        ) : section.kind === "quotes" ? (
          <QuoteList locale={locale} />
        ) : articles.length === 0 ? (
          <div className="flex flex-col gap-5">
            <EmptyArt title={t.section.emptyTitle} text={pending ? t.section.reviewPending.replace("{n}", formatNumber(pending, locale)) : t.section.empty} />
            {(
              <nav aria-label={t.section.exploreOthers} className="flex flex-wrap items-center justify-center gap-2">
                <span className="w-full text-center text-sm text-muted-foreground">{t.section.exploreOthers}</span>
                {mainNav
                  .filter((n) => n.href !== `/${slug}`)
                  .map((n) => (
                    <Link key={n.href} href={href(locale, n.href)} className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold hover:border-primary hover:text-primary">
                      {n[locale]}
                    </Link>
                  ))}
              </nav>
            )}
          </div>
        ) : (
          <section>
            <h2 className="mb-4 text-2xl text-brand-deep">{t.section.articles}</h2>
            {featured && (
              <Link
                href={href(locale, `/${featured.sectionSlug}/${featured.categorySlug ?? "general"}/${featured.slug}`)}
                className="group mb-5 grid overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition hover:border-primary/30 hover:shadow-float md:grid-cols-[1.1fr_1fr]"
              >
                <div className="relative grid min-h-44 place-items-center overflow-hidden bg-secondary/70 p-8">
                  <div className="blueprint__grid opacity-70" aria-hidden />
                  <IconArt icon={section.icon} section={slug} className="max-w-[10rem]" />
                </div>
                <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
                  <span className="w-fit rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-warning">{t.section.featured}</span>
                  <h3 className="text-2xl leading-snug text-brand-deep group-hover:text-primary">{featured.title}</h3>
                  {featured.excerpt && <p className="text-muted-foreground">{featured.excerpt}</p>}
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    {t.section.readMore} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )}
            {rest.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((a) => (
                  <ArticleCard key={a.id} a={a} locale={locale} />
                ))}
              </div>
            )}
          </section>
        )}

        {slug === "blog" && (
          <div className="hero-pattern flex flex-col items-start gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
              <PenLine className="size-7" />
            </span>
            <span className="flex-1">
              <span className="block font-display text-2xl">{t.blog.cta}</span>
              <span className="mt-1 block text-white/80">{t.blog.ctaText}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <Link href={href(locale, "/write")} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent">
                {t.blog.ctaButton} <ArrowRight className="size-4" />
              </Link>
              <a href={href(locale, "/rss.xml")} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold">
                <Rss className="size-4" /> {t.blog.rss}
              </a>
            </span>
          </div>
        )}

        {slug === "education" && (
          <Link href={href(locale, "/exams")} className="hero-pattern group flex flex-col items-start gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
              <ClipboardCheck className="size-7" />
            </span>
            <span className="flex-1">
              <span className="block font-display text-2xl">{t.section.examsCta}</span>
              <span className="mt-1 block text-white/80">{t.section.examsCtaText}</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent">
              {t.home.startExam} <ArrowRight className="size-4" />
            </span>
          </Link>
        )}
      </div>
    </>
  );
}
