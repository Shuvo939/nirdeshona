import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleList, DocumentList, QuoteList } from "@/components/content/lists";
import { PageHero } from "@/components/ui/page-hero";
import { isSectionSlug } from "@/config/site";
import { getCategories, getSection } from "@/lib/content/queries";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

async function load(lang: string, slug: string) {
  if (!isLocale(lang) || !isSectionSlug(slug)) notFound();
  const section = await getSection(slug);
  if (!section || !section.isActive) notFound();
  return { locale: lang as Locale, section };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]">): Promise<Metadata> {
  const { lang, section: slug } = await params;
  const { locale, section } = await load(lang, slug);
  return { title: pick(section, "name", locale), description: pick(section, "tagline", locale), alternates: { canonical: `/${locale}/${slug}` } };
}

export default async function SectionPage({ params }: PageProps<"/[lang]/[section]">) {
  const { lang, section: slug } = await params;
  const { locale, section } = await load(lang, slug);
  const t = getDict(locale);
  const categories = await getCategories(section.id);
  const name = pick(section, "name", locale);

  return (
    <>
      <PageHero title={name} text={pick(section, "tagline", locale)} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: name }]} />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {categories.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-4 text-xl font-bold text-brand-deep">{t.section.categories}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((c) => (
                <Link key={c.id} href={href(locale, `/${slug}/${c.slug}`)} className="rounded-2xl border border-border bg-card px-4 py-3 text-center font-semibold shadow-sm hover:border-primary hover:text-primary">
                  {pick(c, "name", locale)}
                </Link>
              ))}
            </div>
          </section>
        )}

        {section.kind === "resource" ? (
          <DocumentList locale={locale} />
        ) : section.kind === "quotes" ? (
          <QuoteList locale={locale} />
        ) : (
          <ArticleList locale={locale} sectionId={section.id} />
        )}
      </div>
    </>
  );
}
