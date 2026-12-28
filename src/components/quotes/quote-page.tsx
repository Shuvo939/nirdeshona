import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ExternalLink, Quote } from "@/components/icons";

import { CommentThread } from "@/components/community/comment-thread";
import { QuoteActions, QuoteCard } from "@/components/quotes/quote-card";
import { authorHref, categoryName, quotesHref } from "@/components/quotes/quote-item";
import { QuoteRead } from "@/components/quotes/quote-read";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { ShareLinks } from "@/components/quotes/share-links";
import { SourceLine } from "@/components/quotes/source-line";
import Link from "@/components/ui/link";
import { site } from "@/config/site";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getQuote, relatedQuotes } from "@/lib/quotes/queries";
import { quotationLd } from "@/lib/seo/json-ld";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

const isId = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);

async function load(lang: string, id: string) {
  if (!isLocale(lang) || !isId(id)) notFound();
  const q = await getQuote(lang, id).catch(() => null);
  if (!q) notFound();
  return { locale: lang as Locale, q };
}

const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export async function quoteMetadata(lang: string, id: string): Promise<Metadata> {
  const { q } = await load(lang, id);
  const picture = publicUrl(q.shareImage);
  const images = picture ? [{ url: picture, width: 1200, height: 630, alt: `“${short(q.text, 160)}” — ${q.author}` }] : undefined;
  return {
    title: `“${short(q.text, 60)}” — ${q.author}`,
    description: short(q.text, 200),
    // The same quote opens in both languages; search engines keep the one it is written in.
    alternates: { canonical: `/${q.locale}/quotes/${q.categorySlug ?? "general"}/${q.id}` },
    openGraph: { type: "article", title: `“${short(q.text, 90)}” — ${q.author}`, description: q.source ?? undefined, ...(images && { images }) },
    ...(images && { twitter: { card: "summary_large_image" as const, images: images.map((i) => i.url) } }),
  };
}

/** One quote: large, with every action and share link, then more by the author and on the topic. */
export async function QuotePage({ lang, category, id }: { lang: string; category: string; id: string }) {
  const { locale, q } = await load(lang, id);
  if (category !== (q.categorySlug ?? "general")) permanentRedirect(href(locale, `/quotes/${q.categorySlug ?? "general"}/${q.id}`));
  const t = getDict(locale);
  const L = t.quotes;
  const related = await relatedQuotes(locale, q, 16).catch(() => []);
  const same = (r: { author: string; authorSlug: string | null }) => (q.authorSlug ? r.authorSlug === q.authorSlug : r.author === q.author);
  const byAuthor = related.filter((r) => same(r));
  const onTopic = related.filter((r) => !same(r));
  const cat = categoryName(q, locale);
  const path = `/${locale}/quotes/${q.categorySlug ?? "general"}/${q.id}`;

  return (
    <QuotesFrame locale={locale}>
      <JsonLd data={quotationLd({ text: q.text, author: q.author, authorSlug: q.authorSlug, source: q.source, checked: q.sourceState === "checked", locale: q.locale, path: `/${q.locale}/quotes/${q.categorySlug ?? "general"}/${q.id}`, topic: cat ?? null })} />
      <QuoteRead q={{ id: q.id, quiet: q.quiet, categorySlug: q.categorySlug, authorSlug: q.authorSlug }} />
      <div className="flex flex-col gap-2 sm:gap-4">
        <nav aria-label={t.quotes.topics} className="flex flex-wrap items-center gap-1.5 px-1 text-sm text-muted-foreground max-sm:px-3">
          <Link href={href(locale, "/quotes")} className="hover:text-foreground hover:underline">
            {L.space.name}
          </Link>
          {cat && q.categorySlug && (
            <>
              <span aria-hidden>/</span>
              <Link href={href(locale, `/quotes/${q.categorySlug}`)} className="hover:text-foreground hover:underline">
                {cat}
              </Link>
            </>
          )}
        </nav>
        <figure className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-10">
          <h1 className="sr-only">
            {L.space.name}: {q.author}
          </h1>
          <Quote className="size-10 text-accent/80" aria-hidden />
          <blockquote lang={q.locale} className={q.text.length > 220 ? "mt-4 font-display text-xl leading-[1.75] sm:text-2xl sm:leading-[1.75]" : "mt-4 font-display text-2xl leading-[1.6] sm:text-[2rem] sm:leading-[1.55]"}>
            {q.text}
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <span className="h-px w-8 bg-accent" aria-hidden />
            <span>
              <Link href={authorHref(locale, q)} className="font-semibold hover:underline">
                {q.author}
              </Link>
              <SourceLine q={q} labels={L} full />
              {q.checkedUrl && (
                <a href={q.checkedUrl} target="_blank" rel="noopener nofollow" className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                  {L.checkedAt} <ExternalLink className="size-3" aria-hidden />
                </a>
              )}
              {q.translator && <span className="mt-0.5 block text-xs text-muted-foreground">{L.translator}: {q.translator}</span>}
            </span>
          </figcaption>
          {(q.meaning || q.context || q.original) && (
            <dl className="mt-6 flex flex-col gap-4 rounded-2xl bg-foreground/[0.03] p-4 text-[15px] leading-relaxed sm:p-5" lang={q.locale}>
              {[
                { k: L.meaning, v: q.meaning },
                { k: L.context, v: q.context },
                { k: L.original, v: q.original },
              ].map(
                (x) =>
                  x.v && (
                    <div key={x.k}>
                      <dt lang={locale} className="text-xs font-semibold text-muted-foreground">{x.k}</dt>
                      <dd className="mt-0.5 whitespace-pre-line">{x.v}</dd>
                    </div>
                  ),
              )}
            </dl>
          )}
          {q.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {q.tags.map((x) => (
                <li key={x.slug}>
                  <Link href={href(locale, `/quotes/all?tag=${x.slug}`)} className="inline-flex h-8 items-center rounded-full bg-foreground/[0.05] px-3 text-sm font-medium text-foreground/80 transition hover:bg-foreground/10">
                    #{locale === "en" ? x.en : x.bn}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-3">
            <QuoteActions q={q} locale={locale} labels={L} wide />
            <ShareLinks url={`${site.url}${path}`} text={`“${short(q.text, 200)}” — ${q.author}`} labels={{ copyLink: L.copyLink, linkCopied: L.linkCopied }} />
          </div>
        </figure>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6">
          <CommentThread
            target={{ kind: "quote", id: q.id }}
            locale={locale}
            loginHref={`${href(locale, "/login")}?next=${encodeURIComponent(`${path}#comments`)}`}
            signupHref={href(locale, "/signup")}
            postAuthorId={null}
            labels={t.community}
          />
        </div>
        {[
          { key: "author", title: L.byAuthor.replace("{author}", q.author), all: authorHref(locale, q), list: byAuthor.slice(0, 4) },
          { key: "topic", title: L.related, all: quotesHref(locale, { cat: q.categorySlug }), list: onTopic.slice(0, 6) },
        ].map(
          (x) =>
            x.list.length > 0 && (
              <section key={x.key} className="flex flex-col gap-2 sm:gap-4">
                <div className="mt-3 flex items-center justify-between gap-3 px-1 max-sm:px-3">
                  <h2 className="text-lg font-bold">{x.title}</h2>
                  <Link href={x.all} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground">
                    {t.ui.viewAll}
                  </Link>
                </div>
                {x.list.map((r) => (
                  <QuoteCard key={r.id} q={r} locale={locale} labels={L} />
                ))}
              </section>
            ),
        )}
      </div>
    </QuotesFrame>
  );
}
