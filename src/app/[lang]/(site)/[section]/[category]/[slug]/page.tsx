import { AdSlot } from "@/components/ads/ad-slot";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import type React from "react";
import { ArrowRight, ChevronDown, Clock, Eye, Flame, Info, Languages, Link2, MessageCircle, MessageCircleQuestion } from "@/components/icons";
import Link from "@/components/ui/link";

import { ArticleRow, LangBadge } from "@/components/content/article-card";
import { postHref } from "@/components/blog/feed-post";
import { CommentThread } from "@/components/community/comment-thread";
import { PostReactions } from "@/components/community/post-reactions";
import { SeriesBox } from "@/components/content/series-box";
import { seriesParts } from "@/lib/content/series";
import { PostToolbar } from "@/components/community/post-toolbar";
import { Toc } from "@/components/content/article-tools";
import { ReadingSize } from "@/components/content/reading-size";
import { SaveOffline } from "@/components/offline/save-offline";
import { RichMarkdown } from "@/components/content/rich-markdown";
import { QuotePage, quoteMetadata } from "@/components/quotes/quote-page";
import { Icon } from "@/components/ui/icon";
import { FollowPerson } from "@/components/people/follow-person";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Crumbs, Eyebrow } from "@/components/ui/page-hero";
import { SideFrame } from "@/components/ui/side-frame";
import { CommunityFrame } from "@/components/social/frame";
import { isSectionSlug } from "@/config/site";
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
import { absoluteUrl, href } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";
import { articleLd, breadcrumbLd } from "@/lib/seo/json-ld";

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

const versionPath = (v: { locale: string; sectionSlug: string; categorySlug: string | null; slug: string }) => absoluteUrl(v.locale, `/${v.sectionSlug}/${v.categorySlug ?? "general"}/${v.slug}`);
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
  const { locale, article, authorName, authorImage, authorUsername, authorBio, sectionSlug, categorySlug, translated } = await load(lang, s, slug);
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
  const isBlog = sectionSlug === BLOG_SECTION && !!section;
  const [byAuthor, popular, topics] = section
    ? await Promise.all([
        article.authorId ? moreByAuthor(locale, article.authorId, article.id, 4).catch(() => []) : Promise.resolve([]),
        popularPosts(locale, section.id, 5, article.id).catch(() => []),
        getCategories(section.id).catch(() => []),
      ])
    : [[], [], []];
  const source = sourceLabel(article.sourceName, article.sourceUrl);
  const articlePath = href(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(articlePath)}`;
  const sectionName = section ? pick(section, "name", locale) : sectionSlug;
  const care = category?.expertReview ?? (sectionSlug === "legal" || sectionSlug === "health" ? sectionSlug : null);
  const disclaimer = care === "legal" ? t.article.disclaimerLegal : care === "health" ? t.article.disclaimerHealth : null;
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
            <details className="group -mx-4 mt-5 border-b border-border px-4 sm:mx-0 sm:rounded-2xl sm:border sm:px-0 xl:hidden">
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
            <SaveOffline title={article.title} labels={t.ui.offline} />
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
                  url: absoluteUrl(locale, `/${sectionSlug}/${categorySlug ?? "general"}/${article.slug}`),
                },
              }}
            />
            </div>
          </div>
        </div>
  );

  const A = t.article;
  const F = t.blog.feed;
  const n = (v: number) => formatNumber(v, locale);
  const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";
  const sectionHref = href(locale, `/${sectionSlug}`);

  // ── Left column: who wrote it, and the section's topics.
  const authorCard = (
    <section className={`${card} text-center`}>
      <p className="mb-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">{F.aboutAuthor}</p>
      <UserAvatar name={authorName ?? F.team} image={authorImage} className="mx-auto size-16 text-xl" />
      <p className="mt-2 font-semibold">{authorName ?? F.team}</p>
      {authorBio && <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-muted-foreground">{authorBio}</p>}
      {authorHref && (
        <Link href={authorHref} className="mt-3 inline-flex items-center justify-center rounded-full border border-border px-4 py-1.5 text-sm font-semibold transition hover:bg-muted">
          {F.viewProfile}
        </Link>
      )}
    </section>
  );
  const topicsCard = topics.length > 0 && (
    <section className={card}>
      <h2 className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
        <Icon section={sectionSlug} className="size-4" /> {A.topicsIn.replace("{name}", sectionName)}
      </h2>
      <div className="flex flex-wrap gap-1.5">
        {topics.map((c) => (
          <Link
            key={c.id}
            href={href(locale, `/${sectionSlug}/${c.slug}`)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${c.slug === categorySlug ? "border-transparent bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}
          >
            {pick(c, "name", locale)}
          </Link>
        ))}
      </div>
      <Link href={sectionHref} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
        {A.allIn.replace("{name}", sectionName)} <ArrowRight className="size-3.5" />
      </Link>
    </section>
  );
  const left = (
    <>
      {authorCard}
      {topicsCard}
    </>
  );

  // ── Right column: contents, the post in numbers, more to read, and a next step.
  const stat = (icon: React.ReactNode, value: string, label: string) => (
    <div className="rounded-xl bg-foreground/[0.04] px-2 py-2.5">
      <dt className="sr-only">{label}</dt>
      <dd className="flex flex-col items-center gap-0.5">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-base font-bold tabular-nums">{value}</span>
        <span className="text-[11px] leading-none text-muted-foreground">{label}</span>
      </dd>
    </div>
  );
  const linkList = (items: typeof popular, numbered: boolean) => (
    <ol className="flex flex-col gap-0.5">
      {items.map((p, i) => (
        <li key={p.id}>
          <Link href={postHref(locale, p)} className="group flex gap-3 rounded-xl p-2 transition hover:bg-muted">
            {numbered && <span className="font-display text-xl leading-none text-muted-foreground/60">{n(i + 1)}</span>}
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">{p.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {n(p.views)} {F.views}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
  const right = (
    <>
      {toc.length > 0 && <Toc items={toc} title={t.ui.toc} className="rounded-2xl p-4" />}
      <section className={card}>
        <h2 className="mb-3 text-sm font-semibold">{A.glance}</h2>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {stat(<Clock className="size-4" />, n(article.readingMinutes), A.minutes)}
          {stat(<Eye className="size-4" />, n(article.views), A.reads)}
          {stat(<MessageCircle className="size-4" />, n(commentTotal), A.comments)}
        </dl>
        {article.publishedAt && (
          <p className="mt-3 text-xs text-muted-foreground">
            {A.published}: <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt, locale)}</time>
          </p>
        )}
      </section>
      <AdSlot slot="article-side" wideOnly />
      {byAuthor.length > 0 && (
        <section className={card}>
          <h2 className="mb-1 text-sm font-semibold">{F.moreByAuthor}</h2>
          {linkList(byAuthor, false)}
        </section>
      )}
      {popular.length > 0 && (
        <section className={card}>
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <Flame className="size-4 text-warning" /> {F.popularPosts}
          </h2>
          {linkList(popular, true)}
        </section>
      )}
      {/* The blog is written by the team; readers are invited to ask the community instead. */}
      <section className="hero-pattern rounded-2xl p-5 text-white">
          <MessageCircleQuestion className="size-7" />
          <p className="mt-2 font-display text-lg leading-snug">{A.askTitle}</p>
          <p className="mt-1 text-sm text-white/80">{A.askText}</p>
          <Link href={href(locale, "/community/groups")} className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
            {A.ask}
          </Link>
      </section>
    </>
  );

  // ── Middle column: one card (header, text, reactions), then comments, then more to read.
  const main = (
    <article>
      <ViewBeacon type="article" id={article.id} />
      {isBlog && <RecordRead id={article.id} cat={categorySlug} author={article.authorId} />}
      <div className="sm:rounded-3xl sm:border sm:border-border sm:bg-card sm:p-8 sm:pb-3 sm:shadow-soft">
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
        {article.locale !== locale && (
          <p className="mb-6 flex gap-3 rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed text-foreground/85">
            <Languages className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            {t.article.onlyIn.replace("{lang}", t.article.langNames[article.locale === "en" ? "en" : "bn"])}
          </p>
        )}
        {disclaimer && (
          <p className="mb-6 flex gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm leading-relaxed text-foreground/85">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" /> {disclaimer}
          </p>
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
        <div className="-mx-4 mt-8 border-b border-border sm:mx-0 sm:border-b-0">
          <PostReactions
            bleed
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

      <AdSlot slot="article-end" className="mt-6" />

      <div className="-mx-4 px-4 pt-4 sm:glass-card sm:mx-0 sm:mt-5 sm:rounded-3xl sm:border sm:p-6">
        <CommentThread
          target={{ kind: "article", id: article.id }}
          locale={locale}
          loginHref={`${loginHref}%23comments`}
          signupHref={href(locale, "/signup")}
          postAuthorId={article.authorId}
          labels={t.community}
        />
      </div>

      {/* LinkedIn-style "about the author", after the conversation: who wrote it, follow, their profile, and more of their writing. */}
      {article.authorId && authorName && authorHref && (
        <section aria-label={t.people.writtenBy} className="-mx-4 mt-6 overflow-hidden bg-card shadow-soft sm:mx-0 sm:rounded-3xl">
          <div aria-hidden className="h-16 bg-gradient-to-r from-foreground/[0.06] via-foreground/[0.03] to-foreground/[0.08] sm:h-20" />
          <div className="px-4 pb-5 sm:px-6">
            <div className="-mt-9 flex items-end justify-between gap-3 sm:-mt-11">
              <Link href={authorHref} aria-label={authorName} className="relative z-10 shrink-0 rounded-full ring-4 ring-card">
                <UserAvatar name={authorName} image={authorImage} className="size-[4.5rem] text-xl sm:size-20" />
              </Link>
            </div>
            <p className="mt-3 text-xs font-semibold text-muted-foreground">{t.people.writtenBy}</p>
            <Link href={authorHref} className="text-xl font-bold leading-tight hover:underline">
              {authorName}
            </Link>
            {authorBio && <p className="mt-1 line-clamp-3 text-[15px] leading-relaxed text-foreground/75">{authorBio}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <FollowPerson userId={article.authorId} locale={locale} loginHref={loginHref} labels={t.people} showCount />
              <Link href={authorHref} className="inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted">
                {F.viewProfile}
              </Link>
            </div>
          </div>
          {byAuthor.length > 0 && (
            <div className="border-t border-border px-4 py-4 sm:px-6">
              <h2 className="mb-2 font-semibold">{t.people.moreFrom.replace("{name}", authorName)}</h2>
              <ul className="flex flex-col divide-y divide-border">
                {byAuthor.map((p) => {
                  const pic = publicUrl(p.coverKey);
                  return (
                    <li key={p.id}>
                      <Link href={postHref(locale, p)} className="group flex items-center gap-3 py-3">
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[15px] font-semibold leading-snug group-hover:underline">{p.title}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {n(p.views)} {F.views}
                          </span>
                        </span>
                        {pic && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pic} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <h2 className="text-xl font-bold">{t.community.keepReading}</h2>
            <Link
              href={href(locale, categorySlug ? `/${sectionSlug}/${categorySlug}` : `/${sectionSlug}`)}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
            >
              {t.ui.viewAll} <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {related.slice(0, 6).map((a) => (
              <ArticleRow key={a.id} a={a} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </article>
  );

  const ld = (
    <JsonLd
      data={[
        articleLd({
          url: articlePath,
          title: article.title,
          description: article.seoDescription ?? article.excerpt,
          image: cover,
          locale: article.locale,
          publishedAt: article.publishedAt,
          updatedAt: article.updatedAt,
          authors: [
            ...(authorName ? [{ name: authorName, url: authorHref }] : []),
            ...others.map((o) => ({ name: o.name, url: profileHref(locale, o) })),
          ],
          section: sectionName,
        }),
        breadcrumbLd([...crumbs, { label: article.title, href: articlePath }]),
      ]}
    />
  );

  return isBlog ? (
    <CommunityFrame locale={locale} footer="article" left={left} right={right} className="feed-canvas--sm">
      {ld}
      {main}
    </CommunityFrame>
  ) : (
    <SideFrame locale={locale} footer="article" left={left} right={right}>
      {ld}
      {main}
    </SideFrame>
  );
}
