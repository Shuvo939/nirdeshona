import type { Metadata } from "next";
import { FileText } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound, permanentRedirect } from "next/navigation";

import { BlogHome } from "@/components/blog/blog-home";
import { ArticleCard } from "@/components/content/article-card";
import { DocumentList } from "@/components/content/lists";
import { EmptyArt } from "@/components/illustrations/art";
import { Icon } from "@/components/ui/icon";
import { Eyebrow, HeroStats, PageHero } from "@/components/ui/page-hero";
import { isMergedSection, isSectionSlug } from "@/config/site";
import { categoryCounts, getCategories, getCategory, getCategoryById as getSiblingParent, getSection, getSubcategories, listArticles } from "@/lib/content/queries";
import { formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { absoluteUrl, cn, href } from "@/lib/utils";

// Cached (ISR): rendered on first visit, rebuilt in the background every 10 minutes or on edits.
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

async function load(lang: string, sectionSlug: string, categorySlug: string) {
  if (!isLocale(lang) || !isSectionSlug(sectionSlug)) notFound();
  if (isMergedSection(sectionSlug)) {
    // Moved into the blog as a sub-category (a slug the blog already had got the section's name in front).
    const blog = await getSection("blog");
    const moved = blog ? ((await getCategory(blog.id, `${sectionSlug}-${categorySlug}`)) ?? (await getCategory(blog.id, categorySlug))) : null;
    permanentRedirect(href(lang, `/blog/${moved?.isActive ? moved.slug : sectionSlug}`));
  }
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
    alternates: { canonical: absoluteUrl(d.locale, `/${section}/${category}`) },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[section]/[category]">) {
  const { lang, section: s, category: c } = await params;
  const { locale, section, category } = await load(lang, s, c);
  const t = getDict(locale);
  const sectionName = pick(section, "name", locale);
  const name = pick(category, "name", locale);
  const [siblings, counts, articles, parent] = await Promise.all([
    getCategories(section.id),
    categoryCounts(section.id, section.kind, locale),
    section.kind === "knowledge" && s !== "blog" ? listArticles({ locale, sectionId: section.id, categoryId: category.id, limit: 30 }) : Promise.resolve([]),
    category.parentId ? getSiblingParent(section.id, category.parentId) : Promise.resolve(null),
  ]);
  // A blog topic with sub-categories (Education → SSC, HSC…): the topic and its sub-categories.
  const top = parent ?? category;
  const kids = await getSubcategories(top.id);
  // A blog topic is the blog's home with one topic: the same sidebars, cards and feed.
  if (s === "blog") return <BlogHome locale={locale} sectionId={section.id} categories={siblings} counts={counts} topic={{ id: category.id, slug: category.slug, name, text: pick(category, "description", locale) || null, top, kids }} />;
  const unit = section.kind === "resource" ? t.section.docUnit : t.section.articleUnit;

  return (
    <>
      <PageHero
        title={name}
        text={pick(category, "description", locale) || pick(section, "tagline", locale)}
        crumbs={[
          { label: t.nav.home, href: href(locale, "/") },
          { label: sectionName, href: href(locale, `/${s}`) },
          ...(parent ? [{ label: pick(parent, "name", locale), href: href(locale, `/${s}/${parent.slug}`) }] : []),
          { label: name },
        ]}
        eyebrow={
          <Eyebrow>
            <Icon name={section.icon} section={s} className="size-3.5" /> {sectionName}
          </Eyebrow>
        }
      >
        <HeroStats items={[{ icon: <FileText className="size-4" />, label: `${formatNumber(counts.get(category.id) ?? 0, locale)} ${unit}` }]} />
      </PageHero>

      <div className="mx-auto max-w-6xl px-4">
        {siblings.length > 1 && (
          <nav aria-label={t.section.categories} className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={href(locale, `/${s}`)} className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium shadow-soft">
              {t.section.allIn}
            </Link>
            {siblings.map((x) => (
              <Link
                key={x.id}
                href={href(locale, `/${s}/${x.slug}`)}
                aria-current={x.id === top.id ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm font-medium shadow-soft transition",
                  x.id === top.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:text-primary",
                )}
              >
                {pick(x, "name", locale)}
              </Link>
            ))}
          </nav>
        )}
        {kids.length > 0 && (
          <nav aria-label={pick(top, "name", locale)} className="no-scrollbar -mx-4 -mt-5 mb-8 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link
              href={href(locale, `/${s}/${top.slug}`)}
              aria-current={category.id === top.id ? "page" : undefined}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition", category.id === top.id ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}
            >
              {t.section.allIn}
            </Link>
            {kids.map((x) => (
              <Link
                key={x.id}
                href={href(locale, `/${s}/${x.slug}`)}
                aria-current={x.id === category.id ? "page" : undefined}
                className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition", x.id === category.id ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}
              >
                {pick(x, "name", locale)}
                {(counts.get(x.id) ?? 0) > 0 && <span className="ml-1 opacity-60">{formatNumber(counts.get(x.id) ?? 0, locale)}</span>}
              </Link>
            ))}
          </nav>
        )}

        {section.kind === "resource" ? (
          <DocumentList locale={locale} categoryId={category.id} />
        ) : articles.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={t.section.empty} />
        ) : (
          <>
            {articles.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {articles.map((a) => (
                  <ArticleCard key={a.id} a={a} locale={locale} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
