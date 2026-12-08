import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronDown, Clock, Eye, Info, Languages, Link2 } from "lucide-react";
import Link from "@/components/ui/link";

import { ArticleCard, LangBadge } from "@/components/content/article-card";
import { CommentThread } from "@/components/community/comment-thread";
import { PostReactions } from "@/components/community/post-reactions";
import { PostToolbar } from "@/components/community/post-toolbar";
import { ReadingProgress, Toc } from "@/components/content/article-tools";
import { RichMarkdown } from "@/components/content/rich-markdown";
import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { isSectionSlug, site } from "@/config/site";
import { ViewBeacon } from "@/components/content/view-beacon";
import { getArticle, publishedArticlePaths, getCategory, getSection, relatedArticles } from "@/lib/content/queries";
import { coAuthors, type PostAuthor } from "@/lib/blog/queries";
import { sourceLabel } from "@/lib/blog/rules";
import { countThread } from "@/lib/community/comments";
import { reactionSummary } from "@/lib/community/reactions";
import { extractToc } from "@/lib/content/toc";
import { hreflangs } from "@/lib/content/versions";
import { formatDate, formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

// Cached for everyone and rebuilt in the background at most every 10 minutes (or at once
// when an editor saves). Everything about the viewer loads in the browser.
export const revalidate = 86400;

// Published articles are rendered at build time (Node, no CPU limit), so right after a deploy no reader
// waits for — or gets a 503 from — a cold render on the Worker. New ones render on first visit.
export async function generateStaticParams({ params }: { params: { lang: string } }) {
  return (await publishedArticlePaths()).filter((p) => p.lang === params.lang).map(({ section, category, slug }) => ({ section, category, slug }));
}

async function load(lang: string, section: string, slug: string) {
  if (!isLocale(lang) || !isSectionSlug(section)) notFound();
  const row = await getArticle(lang, decodeURIComponent(slug));
  if (!row) notFound();
  return { locale: lang as Locale, ...row };
}

const versionPath = (v: { locale: string; sectionSlug: string; categorySlug: string | null; slug: string }) => `/${v.locale}/${v.sectionSlug}/${v.categorySlug ?? "general"}/${v.slug}`;
const OG_LOCALE: Record<string, string> = { bn: "bn_BD", en: "en_US" };

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]/[category]/[slug]">): Promise<Metadata> {
  const { lang, section, slug } = await params;
  const { article, sectionSlug, categorySlug, versions, originalLocale } = await load(lang, section, slug);
  const cover = publicUrl(article.coverKey);
  const own = article.locale === lang;
  // Each version's canonical is its own URL. A version shown under the other language's pages (no
  // translation yet) points at its own URL and carries no hreflang, so nothing is duplicated.
  const languages = own ? hreflangs(versions.map((v) => ({ locale: v.locale, url: versionPath(v) })), originalLocale) : null;
  return {
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt ?? undefined,
    alternates: { canonical: versionPath({ ...article, sectionSlug, categorySlug }), ...(languages ? { languages } : {}) },
    openGraph: {
      type: "article",
      locale: OG_LOCALE[article.locale],
      alternateLocale: own ? versions.filter((v) => v.locale !== article.locale).map((v) => OG_LOCALE[v.locale]) : undefined,
      publishedTime: article.publishedAt?.toISOString(),
      images: cover ? [cover] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/[section]/[category]/[slug]">) {
  const { lang, section: s, category: c, slug } = await params;
  const { locale, article, authorName, authorImage, authorUsername, sectionSlug, categorySlug, translated } = await load(lang, s, slug);
  // The other-language version was opened but this language has its own: go there.
  if (translated) permanentRedirect(href(locale, `/${translated.sectionSlug}/${translated.categorySlug ?? "general"}/${translated.slug}`));
  // One canonical URL per article.
  if (s !== sectionSlug || c !== (categorySlug ?? "general")) permanentRedirect(href(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`));

  const t = getDict(locale);
  const section = await getSection(sectionSlug);
  const [category, related, reactions, commentTotal, coAuthorMap] = await Promise.all([
    section && categorySlug ? getCategory(section.id, categorySlug) : null,
    relatedArticles(locale, article),
    reactionSummary(article.id, null),
    countThread({ kind: "article", id: article.id }).catch(() => 0),
    coAuthors([article.id]).catch(() => new Map<string, PostAuthor[]>()),
  ]);
  const others = coAuthorMap.get(article.id) ?? [];
  const source = sourceLabel(article.sourceName, article.sourceUrl);
  const articlePath = href(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(articlePath)}`;
  const sectionName = section ? pick(section, "name", locale) : sectionSlug;
  const disclaimer = sectionSlug === "legal" ? t.article.disclaimerLegal : sectionSlug === "health" ? t.article.disclaimerHealth : null;
  const cover = publicUrl(article.coverKey);
  const toc = extractToc(article.body);
  const suggestHref = `${href(locale, "/contact")}?topic=report&page=${encodeURIComponent(articlePath)}&message=${encodeURIComponent(t.community.reportPrefill.replace("{title}", article.title))}`;
  const reactionLabels = { ...t.community, copyLink: t.ui.copyLink };
  const authorHref = article.authorId ? profileHref(locale, { id: article.authorId, username: authorUsername }) : null;

  const crumbs = [
    { label: t.nav.home, href: href(locale, "/") },
    { label: sectionName, href: href(locale, `/${sectionSlug}`) },
    ...(category ? [{ label: pick(category, "name", locale), href: href(locale, `/${sectionSlug}/${category.slug}`) }] : []),
  ];

  return (
    <article>
      <ViewBeacon type="article" id={article.id} />
      <ReadingProgress targetId="article-body" />
      <PageHero
        compact
        lang={article.locale}
        title={article.title}
        text={article.excerpt}
        crumbs={crumbs}
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Eyebrow>
              <Icon section={sectionSlug} className="size-3.5" /> {category ? pick(category, "name", locale) : sectionName}
            </Eyebrow>
            {article.locale !== locale && <LangBadge locale={article.locale} className="py-1 text-sm" />}
          </span>
        }
      >
        <div className="mt-6 flex flex-col gap-3">
          {/* Author · date, one line. */}
          <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            {authorName && authorHref ? (
              <Link href={authorHref} className="flex min-w-0 items-center gap-2 font-medium text-foreground/85 hover:text-foreground">
                <UserAvatar name={authorName} image={authorImage} className="size-8 text-sm" />
                <span className="truncate hover:underline">{authorName}</span>
              </Link>
            ) : (
              <span className="flex items-center gap-2 font-medium text-foreground/85">
                <UserAvatar name={t.community.teamAuthor} image={null} className="size-8 text-sm" />
                {t.community.teamAuthor}
              </span>
            )}
            {others.map((o) => (
              <span key={o.id} className="flex min-w-0 items-center gap-2">
                <span aria-hidden>&amp;</span>
                <Link href={profileHref(locale, o)} className="truncate font-medium text-foreground/85 hover:text-foreground hover:underline">
                  {o.name}
                </Link>
              </span>
            ))}
            {article.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <time dateTime={article.publishedAt.toISOString()} className="shrink-0">
                  {formatDate(article.publishedAt, locale)}
                </time>
              </>
            )}
          </div>
          {/* One line: reading time and views on the left, save and ⋮ on the right. */}
          <div className="-mx-4 flex items-center justify-between gap-2 border-y border-border px-4 py-1.5 sm:mx-0 sm:px-0">
            <div className="flex min-w-0 items-center gap-4 text-sm text-muted-foreground">
              <span className="flex shrink-0 items-center gap-1.5">
                <Clock className="size-4" /> {formatNumber(article.readingMinutes, locale)} {t.section.minutes}
              </span>
              {article.views > 0 && (
                <span className="flex shrink-0 items-center gap-1.5">
                  <Eye className="size-4" /> {formatNumber(article.views, locale)}
                </span>
              )}
            </div>
            <PostToolbar
              articleId={article.id}
              loginHref={loginHref}
              suggestHref={suggestHref}
              bodyId="article-body"
              labels={reactionLabels}
              pdf={{
                labels: t.pdf,
                data: {
                  locale,
                  title: article.title,
                  kicker: category ? pick(category, "name", locale) : sectionName,
                  author: authorName ?? t.community.teamAuthor,
                  published: article.publishedAt ? formatDate(article.publishedAt, locale) : null,
                  readTime: `${formatNumber(article.readingMinutes, locale)} ${t.section.minutes}`,
                  url: `${site.url}/${locale}/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`,
                },
              }}
            />
          </div>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="mb-6 aspect-[16/9] w-full rounded-2xl object-cover sm:mb-8 sm:rounded-3xl sm:border sm:border-border" />
          )}
          {article.locale !== locale && (
            <p className="mb-6 flex gap-3 rounded-2xl border border-border bg-muted/60 p-4 text-sm leading-relaxed text-foreground/85">
              <Languages className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              {t.article.onlyIn.replace("{lang}", t.article.langNames[article.locale === "en" ? "en" : "bn"])}
            </p>
          )}
          {disclaimer && (
            <p className="mb-6 flex gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm leading-relaxed text-foreground/85">
              <Info className="mt-0.5 size-4 shrink-0 text-accent" /> {disclaimer}
            </p>
          )}
          {toc.length > 2 && (
            <details className="group -mx-4 mb-6 border-b border-border px-4 sm:mx-0 sm:rounded-3xl sm:border sm:bg-card sm:px-0 sm:shadow-soft lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between pb-3.5 pt-1 font-semibold sm:px-5 sm:py-4">
                {t.ui.toc}
                <ChevronDown className="size-4 transition group-open:rotate-180" />
              </summary>
              <ol className="flex flex-col gap-1 border-t border-border py-3 sm:px-5">
                {toc.map((i) => (
                  <li key={i.id} className={i.level === 3 ? "pl-4" : ""}>
                    <a href={`#${i.id}`} className="block py-1 text-[0.95rem] text-muted-foreground hover:text-primary">
                      {i.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <div id="article-body" lang={article.locale} className="sm:rounded-3xl sm:border sm:border-border sm:bg-card sm:p-9 sm:shadow-soft">
            <RichMarkdown className="prose-nd" locale={locale}>{article.body}</RichMarkdown>
            {source && (
              <p className="mt-8 flex gap-3 border-t border-border pt-5 text-sm text-muted-foreground">
                <Link2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {t.blog.post.republished}. {t.blog.post.originally}:{" "}
                  {article.sourceUrl ? (
                    <a href={article.sourceUrl} target="_blank" rel="noreferrer nofollow" className="font-semibold text-foreground/85 underline-offset-2 hover:underline">
                      {source} ↗
                    </a>
                  ) : (
                    <span className="font-semibold text-foreground/85">{source}</span>
                  )}
                </span>
              </p>
            )}
          </div>

          <div className="-mx-4 mt-8 border-y border-border px-4 sm:glass-card sm:mx-0 sm:mt-6 sm:rounded-3xl sm:border sm:px-5 sm:pb-2 sm:pt-1">
            <PostReactions
              articleId={article.id}
              initial={{ counts: reactions.counts, mine: null }}
              commentTotal={commentTotal}
              locale={locale}
              loginHref={loginHref}
              labels={reactionLabels}
            />
          </div>

          <div className="mt-6 flex items-start gap-4 sm:glass-card sm:mt-4 sm:rounded-3xl sm:p-5">
            {authorHref ? (
              <Link href={authorHref} className="shrink-0" aria-label={authorName ?? undefined}>
                <UserAvatar name={authorName ?? t.community.teamAuthor} image={authorImage} className="size-14 text-lg ring-4 ring-muted" />
              </Link>
            ) : (
              <UserAvatar name={t.community.teamAuthor} image={null} className="size-14 text-lg ring-4 ring-muted" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.community.writtenBy}</p>
              {authorHref ? (
                <Link href={authorHref} className="mt-0.5 block text-lg font-semibold hover:underline">
                  {authorName}
                </Link>
              ) : (
                <p className="mt-0.5 text-lg font-semibold">{t.community.teamAuthor}</p>
              )}
              {others.length > 0 && (
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">{t.blog.post.coAuthors}: </span>
                  {others.map((o, i) => (
                    <span key={o.id}>
                      {i > 0 && ", "}
                      <Link href={profileHref(locale, o)} className="font-medium hover:underline">
                        {o.name}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {t.article.updated}: <time dateTime={article.updatedAt.toISOString()}>{formatDate(article.updatedAt, locale)}</time>
              </p>
            </div>
          </div>

          <div className="-mx-4 mt-8 border-t border-border px-4 pt-6 sm:glass-card sm:mx-0 sm:rounded-3xl sm:border sm:p-6">
            <CommentThread
              target={{ kind: "article", id: article.id }}
              locale={locale}
              loginHref={`${loginHref}%23comments`}
              signupHref={href(locale, "/signup")}
              postAuthorId={article.authorId}
              labels={t.community}
            />
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-4">
            {toc.length > 0 && <Toc items={toc} title={t.ui.toc} />}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-10 max-w-6xl px-4">
          <h2 className="mb-5 font-display text-2xl text-brand-deep">{t.community.keepReading}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={a.id} a={a} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
