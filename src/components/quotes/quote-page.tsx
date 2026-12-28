import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Quote } from "@/components/icons";

import { QuoteActions, QuoteCard } from "@/components/quotes/quote-card";
import { categoryName, quotesHref } from "@/components/quotes/quote-item";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { ShareLinks } from "@/components/quotes/share-links";
import Link from "@/components/ui/link";
import { site } from "@/config/site";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getQuote, relatedQuotes } from "@/lib/quotes/queries";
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
  const { locale, q } = await load(lang, id);
  return {
    title: `“${short(q.text, 60)}” — ${q.author}`,
    description: short(q.text, 200),
    alternates: { canonical: `/${locale}/quotes/${q.categorySlug ?? "general"}/${q.id}` },
    openGraph: { type: "article", title: `“${short(q.text, 90)}” — ${q.author}`, description: q.source ?? undefined },
  };
}

/** One quote: large, with every action and share link, then more by the author and on the topic. */
export async function QuotePage({ lang, category, id }: { lang: string; category: string; id: string }) {
  const { locale, q } = await load(lang, id);
  if (category !== (q.categorySlug ?? "general")) permanentRedirect(href(locale, `/quotes/${q.categorySlug ?? "general"}/${q.id}`));
  const t = getDict(locale);
  const L = t.quotes;
  const related = await relatedQuotes(locale, q, 16).catch(() => []);
  const byAuthor = related.filter((r) => r.author === q.author);
  const onTopic = related.filter((r) => r.author !== q.author);
  const cat = categoryName(q, locale);
  const path = `/${locale}/quotes/${q.categorySlug ?? "general"}/${q.id}`;

  return (
    <QuotesFrame locale={locale}>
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
              <Link href={quotesHref(locale, { author: q.author })} className="font-semibold hover:underline">
                {q.author}
              </Link>
              {q.source && <span className="block text-sm text-muted-foreground">{q.source}</span>}
            </span>
          </figcaption>
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-3">
            <QuoteActions q={q} locale={locale} labels={L} open={false} wide />
            <ShareLinks url={`${site.url}${path}`} text={`“${short(q.text, 200)}” — ${q.author}`} labels={{ copyLink: L.copyLink, linkCopied: L.linkCopied }} />
          </div>
        </figure>
        {[
          { key: "author", title: L.byAuthor.replace("{author}", q.author), all: quotesHref(locale, { author: q.author }), list: byAuthor.slice(0, 4) },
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
