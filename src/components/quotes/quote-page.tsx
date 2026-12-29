import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ExternalLink, Quote } from "@/components/icons";

import { QuoteActions, QuoteCard } from "@/components/quotes/quote-card";
import { authorHref, categoryName, quoteHref, quotesHref, type QuoteView } from "@/components/quotes/quote-item";
import { DailyCard } from "@/components/quotes/daily-quote";
import { QuoteRead } from "@/components/quotes/quote-read";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { SourceLine } from "@/components/quotes/source-line";
import Link from "@/components/ui/link";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dailyQuotes } from "@/lib/quotes/daily";
import { isQuoteId, isQuoteNo } from "@/lib/quotes/path";
import { getQuote, relatedQuotes } from "@/lib/quotes/queries";
import { quotationLd } from "@/lib/seo/json-ld";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

async function load(lang: string, id: string) {
  if (!isLocale(lang) || !(isQuoteNo(id) || isQuoteId(id))) notFound();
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
    alternates: { canonical: quoteHref(q.locale, q) },
    openGraph: { type: "article", title: `“${short(q.text, 90)}” — ${q.author}`, description: q.source ?? undefined, ...(images && { images }) },
    ...(images && { twitter: { card: "summary_large_image" as const, images: images.map((i) => i.url) } }),
  };
}

/** One quote: large, with every action, then more by the author, today's quote and more on the topic.
 * Its tags are not shown: they work behind the scenes (search, order, suggestions). */
export async function QuotePage({ lang, category, id }: { lang: string; category: string; id: string }) {
  const { locale, q } = await load(lang, id);
  // Another topic in the address, or the id older links have.
  if (category !== (q.categorySlug ?? "general") || !isQuoteNo(id)) permanentRedirect(quoteHref(locale, q));
  const t = getDict(locale);
  const L = t.quotes;
  const [related, daily] = await Promise.all([relatedQuotes(locale, q, 16).catch(() => []), dailyQuotes(locale).catch(() => [])]);
  const same = (r: { author: string; authorSlug: string | null }) => (q.authorSlug ? r.authorSlug === q.authorSlug : r.author === q.author);
  const byAuthor = related.filter((r) => same(r));
  const onTopic = related.filter((r) => !same(r));
  const cat = categoryName(q, locale);

  return (
    <QuotesFrame locale={locale} big>
      <JsonLd data={quotationLd({ text: q.text, author: q.author, authorSlug: q.authorSlug, source: q.source, checked: q.sourceState === "checked", locale: q.locale, path: quoteHref(q.locale, q), topic: cat ?? null })} />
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
        <figure className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-10">
          <h1 className="sr-only">
            {L.space.name}: {q.author}
          </h1>
          <Quote className="size-10 text-accent/80" aria-hidden />
          <blockquote lang={q.locale} className={q.text.length > 220 ? "mt-4 whitespace-pre-line font-display text-xl leading-[1.75] sm:text-2xl sm:leading-[1.75]" : "mt-4 whitespace-pre-line font-display text-2xl leading-[1.6] sm:text-[2rem] sm:leading-[1.55]"}>
            {q.text}
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <span className="mt-3.5 h-px w-8 self-start bg-accent" aria-hidden />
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
                // Most originals are shown in a well-known English translation.
                { k: /^[^\u0600-\u09ff]+$/.test(q.original ?? "") ? L.inEnglish : L.original, v: q.original },
              ].map(
                (x) =>
                  x.v && (
                    <div key={x.k}>
                      <dt lang={locale} className="text-xs font-semibold text-muted-foreground">{x.k}</dt>
                      <dd dir="auto" className="mt-0.5 whitespace-pre-line">{x.v}</dd>
                    </div>
                  ),
              )}
            </dl>
          )}
          <div className="mt-6 border-t border-border pt-3">
            <QuoteActions q={q} locale={locale} labels={L} wide />
          </div>
        </figure>
        <More title={L.byAuthor.replace("{author}", q.author)} all={authorHref(locale, q)} list={byAuthor.slice(0, 4)} locale={locale} />
        {daily.length > 0 && <DailyCard locale={locale} days={daily} title={L.daily} not={q.id} />}
        <More title={L.related} all={quotesHref(locale, { cat: q.categorySlug })} list={onTopic.slice(0, 6)} locale={locale} />
      </div>
    </QuotesFrame>
  );
}

function More({ title, all, list, locale }: { title: string; all: string; list: QuoteView[]; locale: Locale }) {
  const t = getDict(locale);
  if (!list.length) return null;
  return (
    <section className="flex flex-col gap-2 sm:gap-4">
      <div className="mt-3 flex items-center justify-between gap-3 px-1 max-sm:px-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <Link href={all} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground">
          {t.ui.viewAll}
        </Link>
      </div>
      {list.map((r) => (
        <QuoteCard key={r.id} q={r} locale={locale} labels={t.quotes} />
      ))}
    </section>
  );
}
