import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronDown, Clock, Info, Languages, Link2 } from "lucide-react";
import Link from "@/components/ui/link";

import { ArticleRow, LangBadge } from "@/components/content/article-card";
import { postHref } from "@/components/blog/feed-post";
import { Rail } from "@/components/ui/rail";
import { railItem } from "@/components/ui/rail-item";
import { CommentThread } from "@/components/community/comment-thread";
import { PostReactions } from "@/components/community/post-reactions";
import { SeriesBox } from "@/components/content/series-box";
import { seriesParts } from "@/lib/content/series";
import { PostToolbar } from "@/components/community/post-toolbar";
import { ReadingProgress, Toc } from "@/components/content/article-tools";
import { ReadingSize } from "@/components/content/reading-size";
import { RichMarkdown } from "@/components/content/rich-markdown";
import { QuotePage, quoteMetadata } from "@/components/quotes/quote-page";
import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Crumbs, Eyebrow, PageHero } from "@/components/ui/page-hero";
import { isSectionSlug, site } from "@/config/site";
import { ViewBeacon } from "@/components/content/view-beacon";
import { RecordRead } from "@/components/blog/record-read";
import { getArticle, publishedArticlePaths, getCategories, getCategory, getSection, relatedArticles } from "@/lib/content/queries";
import { moreByAuthor, popularPosts } from "@/lib/blog/feed";
import { coAuthors, type PostAuthor } from "@/lib/blog/queries";
import { BLOG_SECTION } from "@/lib/blog/rules";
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
  // Blog posts render under the community shell (app/[lang]/(social)/blog).
  return (await publishedArticlePaths())
    .filter((p) => p.lang === params.lang && p.section !== "blog")
    .map(({ section, category, slug }) => ({ section, category, slug }));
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
  if (section === "quotes") return quoteMetadata(lang, slug);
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
  // Quotes have their own page (a quote is addressed by id).
  if (s === "quotes") return <QuotePage lang={lang} category={c} id={slug} />;
  const { locale, article, authorName, authorImage, authorUsername, sectionSlug, categorySlug, translated } = await load(lang, s, slug);
  // The other-language version was opened but this language has its own: go there.
  if (translated) permanentRedirect(href(locale, `/${translated.sectionSlug}/${translated.categorySlug ?? "general"}/${translated.slug}`));
  // One canonical URL per article.
  if (s !== sectionSlug || c !== (categorySlug ?? "general")) permanentRedirect(href(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`));

  const t = getDict(locale);
  const section = await getSection(sectionSlug);
  const [category, related, reactions, commentTotal, coAuthorMap, inSeries] = await Promise.all([
    section && categorySlug ? getCategory(section.id, categorySlug) : null,
    relatedArticles(locale, article, 10),
    reactionSummary(article.id, null),
    countThread({ kind: "article", id: article.id }).catch(() => 0),
    coAuthors([article.id]).catch(() => new Map<string, PostAuthor[]>()),
    article.seriesId ? seriesParts(article.seriesId, locale).catch(() => null) : null,
  ]);
  const others = coAuthorMap.get(article.id) ?? [];
  // Blog posts get social-style side columns on wide screens.
  const isBlog = sectionSlug === BLOG_SECTION && !!section;
  const [byAuthor, popular, blogTopics] = isBlog
    ? await Promise.all([
        article.authorId ? moreByAuthor(locale, article.authorId, article.id, 4).catch(() => []) : Promise.resolve([]),
        popularPosts(locale, section.id, 5, article.id).catch(() => []),
        getCategories(section.id),
      ])
    : [[], [], []];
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

  const eyebrow = (
          <span className="flex flex-wrap items-center gap-2">
            <Eyebrow>
              <Icon section={sectionSlug} className="size-3.5" /> {category ? pick(category, "name", locale) : sectionName}
            </Eyebrow>
            {article.locale !== locale && <LangBadge locale={article.locale} className="py-1 text-sm" />}
          </span>
  );
  const tocBox =
    toc.length > 2 ? (
            <details className={isBlog ? "group -mx-4 mt-5 border-b border-border px-4 sm:mx-0 sm:rounded-2xl sm:border sm:px-0 lg:hidden" : "group -mx-4 mb-6 border-b border-border px-4 sm:mx-0 sm:rounded-3xl sm:border sm:bg-card sm:px-0 sm:shadow-soft lg:hidden"}>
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
    ) : null;
  const meta = (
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
          {/* One line: reading time on the left; text size and ⋮ on the right (reactions, save and views sit under the post). */}
          <div className="-mx-4 flex items-center justify-between gap-2 border-y border-border px-4 py-1.5 sm:mx-0 sm:px-0">
            <div className="flex min-w-0 items-center gap-4 text-sm text-muted-foreground">
              <span className="flex shrink-0 items-center gap-1.5">
                <Clock className="size-4" /> {formatNumber(article.readingMinutes, locale)} {t.section.minutes}
              </span>
            </div>
            <div className="flex shrink-0 items-center">
            <ReadingSize labels={t.ui.readSize} />
            <PostToolbar
              articleId={article.id}
              loginHref={loginHref}
              suggestHref={suggestHref}
              bodyId="article-body"
              labels={reactionLabels}
              authorId={article.authorId}
              afterRemove={isBlog ? href(locale, "/blog") : href(locale, `/${sectionSlug}`)}
              // Edited a day or more after publishing: the date sits in the ⋮ menu (the header already shows author and date).
              updated={
                article.publishedAt && article.updatedAt.getTime() - article.publishedAt.getTime() > 86_400_000
                  ? { label: t.article.updated, date: formatDate(article.updatedAt, locale), iso: article.updatedAt.toISOString() }
                  : null
              }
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
        </div>
  );

  return (
    <article>
      <ViewBeacon type="article" id={article.id} />
      {isBlog && <RecordRead id={article.id} cat={categorySlug} author={article.authorId} />}
      <ReadingProgress targetId="article-body" />
      {!isBlog && (
      <PageHero
        compact
        lang={article.locale}
        title={article.title}
        text={article.excerpt}
        crumbs={crumbs}
        eyebrow={eyebrow}
      >
        {meta}
      </PageHero>
      )}

      <div className={isBlog ? "feed-canvas feed-canvas--sm mx-auto grid max-w-7xl gap-6 px-4 pb-6 pt-4 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[15rem_minmax(0,1fr)_17rem]" : "feed-canvas--sm mx-auto grid max-w-6xl gap-8 px-4 pb-6 lg:grid-cols-[minmax(0,1fr)_17rem]"}>
        {isBlog && (
          <aside className="hidden xl:block">
            <div className="sticky top-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2">
              <section className="rounded-2xl border border-border bg-card p-4 text-center shadow-soft">
                <p className="mb-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.blog.feed.aboutAuthor}</p>
                <UserAvatar name={authorName ?? t.blog.feed.team} image={authorImage} className="mx-auto size-16 text-xl" />
                <p className="mt-2 font-semibold">{authorName ?? t.blog.feed.team}</p>
                {authorHref && (
                  <Link href={authorHref} className="mt-3 inline-flex items-center justify-center rounded-full border border-border px-4 py-1.5 text-sm font-semibold transition hover:bg-muted">
                    {t.blog.feed.viewProfile}
                  </Link>
                )}
              </section>
              {byAuthor.length > 0 && (
                <section className="rounded-2xl border border-border bg-card p-3 shadow-soft">
                  <h2 className="mb-1 px-1 text-sm font-semibold">{t.blog.feed.moreByAuthor}</h2>
                  <ul className="flex flex-col">
                    {byAuthor.map((p) => (
                      <li key={p.id}>
                        <Link href={postHref(locale, p)} className="block rounded-xl px-2 py-2 text-sm font-medium leading-snug transition hover:bg-muted">
                          <span className="line-clamp-2">{p.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {blogTopics.length > 0 && (
                <section className="rounded-2xl border border-border bg-card p-3 shadow-soft">
                  <h2 className="mb-2 px-1 text-sm font-semibold">{t.blog.feed.topics}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {blogTopics.map((c) => (
                      <Link
                        key={c.id}
                        href={href(locale, `/${sectionSlug}/${c.slug}`)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${c.slug === categorySlug ? "border-transparent bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}
                      >
                        {pick(c, "name", locale)}
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </aside>
        )}
        <div className="min-w-0">
          {!isBlog && cover && (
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
          {!isBlog && tocBox}
          {/* Blog posts: the header sits in the middle column, in the same card as the text. */}
          {/* Header, text and the reaction bar form one card; only the comments sit apart. */}
          <div className="sm:rounded-3xl sm:border sm:border-border sm:bg-card sm:p-9 sm:pb-3 sm:shadow-soft">
          {isBlog && (
            <header className="mb-6 sm:mb-8">
              <Crumbs items={crumbs} className="mb-4" />
              <div className="mb-3">{eyebrow}</div>
              <h1 lang={article.locale} className="text-[1.75rem] leading-[1.3] text-brand-deep sm:text-[2.2rem]">
                {article.title}
              </h1>
              {article.excerpt && (
                <p lang={article.locale} className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {article.excerpt}
                </p>
              )}
              {meta}
              {tocBox}
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover" />
              )}
            </header>
          )}
          <div id="article-body" lang={article.locale}>
            <RichMarkdown className="prose-nd" locale={locale}>{article.body}</RichMarkdown>
            {inSeries && <SeriesBox title={inSeries.title} parts={inSeries.parts} currentId={article.id} locale={locale} labels={t.blog.post} />}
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
          <div className="mt-8 border-b border-border pb-1 sm:border-b-0 sm:pb-0">
            <PostReactions
              articleId={article.id}
              initial={{ counts: reactions.counts, mine: null }}
              commentTotal={commentTotal}
              locale={locale}
              loginHref={loginHref}
              labels={reactionLabels}
              withSave
              views={article.views}
            />
          </div>
          </div>

          <div className="-mx-4 px-4 pt-4 sm:glass-card sm:mx-0 sm:mt-6 sm:rounded-3xl sm:border sm:p-6">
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
          <div className="sticky top-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2">
            {toc.length > 0 && <Toc items={toc} title={t.ui.toc} />}
            {popular.length > 0 && (
              <section className="rounded-2xl border border-border bg-card p-3 shadow-soft">
                <h2 className="mb-1 px-1 text-sm font-semibold">{t.blog.feed.popularPosts}</h2>
                <ol className="flex flex-col">
                  {popular.map((p, i) => (
                    <li key={p.id}>
                      <Link href={postHref(locale, p)} className="flex gap-2.5 rounded-xl px-2 py-2 transition hover:bg-muted">
                        <span className="font-display text-lg leading-tight text-muted-foreground/60">{formatNumber(i + 1, locale)}</span>
                        <span className="line-clamp-2 text-sm font-medium leading-snug">{p.title}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <Rail
          className="mx-auto mt-10 max-w-6xl px-4"
          title={t.community.keepReading}
          labels={{ prev: t.ui.slidePrev, next: t.ui.slideNext }}
          all={{ href: href(locale, categorySlug ? `/${sectionSlug}/${categorySlug}` : `/${sectionSlug}`), label: t.ui.viewAll }}
        >
          {related.map((a) => (
            <ArticleRow key={a.id} a={a} locale={locale} className={railItem} />
          ))}
        </Rail>
      )}
    </article>
  );
}
