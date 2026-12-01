import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArticleList, DocumentList, QuoteList } from "@/components/content/lists";
import { PageHero } from "@/components/ui/page-hero";
import { isSectionSlug } from "@/config/site";
import { getCategory, getSection } from "@/lib/content/queries";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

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
    description: pick(d.category, "description", d.locale) || undefined,
    alternates: { canonical: `/${d.locale}/${section}/${category}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[section]/[category]">) {
  const { lang, section: s, category: c } = await params;
  const { locale, section, category } = await load(lang, s, c);
  const t = getDict(locale);
  const sectionName = pick(section, "name", locale);
  const name = pick(category, "name", locale);

  return (
    <>
      <PageHero
        title={name}
        text={pick(category, "description", locale)}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: sectionName, href: href(locale, `/${s}`) }, { label: name }]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {section.kind === "resource" ? (
          <DocumentList locale={locale} categoryId={category.id} />
        ) : section.kind === "quotes" ? (
          <QuoteList locale={locale} categoryId={category.id} />
        ) : (
          <ArticleList locale={locale} sectionId={section.id} categoryId={category.id} />
        )}
      </div>
    </>
  );
}
