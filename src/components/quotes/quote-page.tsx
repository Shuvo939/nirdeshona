import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Quote } from "@/components/icons";

import { QuoteActions, QuoteCard } from "@/components/quotes/quote-card";
import { categoryName, quotesHref } from "@/components/quotes/quote-item";
import { QuoteStateProvider } from "@/components/quotes/quote-state";
import { ShareLinks } from "@/components/quotes/share-links";
import { Icon } from "@/components/ui/icon";
import Link from "@/components/ui/link";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { Rail } from "@/components/ui/rail";
import { railItem } from "@/components/ui/rail-item";
import { site } from "@/config/site";
import { getSection } from "@/lib/content/queries";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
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
  const [related, section] = await Promise.all([relatedQuotes(locale, q, 16).catch(() => []), getSection("quotes")]);
  const byAuthor = related.filter((r) => r.author === q.author);
  const onTopic = related.filter((r) => r.author !== q.author);
  const cat = categoryName(q, locale);
  const path = `/${locale}/quotes/${q.categorySlug ?? "general"}/${q.id}`;
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(path)}`;
  const sectionName = section ? pick(section, "name", locale) : t.section.quoteUnit;
  const labels = { prev: t.ui.slidePrev, next: t.ui.slideNext };

  return (
    <QuoteStateProvider loginHref={loginHref}>
      <PageHero
        narrow
        compact
        title={q.author}
        crumbs={[
          { label: t.nav.home, href: href(locale, "/") },
          { label: sectionName, href: href(locale, "/quotes") },
          ...(cat && q.categorySlug ? [{ label: cat, href: href(locale, `/quotes/${q.categorySlug}`) }] : []),
        ]}
        eyebrow={
          <Eyebrow>
            <Icon section="quotes" className="size-3.5" /> {cat ?? sectionName}
          </Eyebrow>
        }
      >
        <figure className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-10">
          <Quote className="size-10 text-accent/80" aria-hidden />
          <blockquote lang={q.locale} className={q.text.length > 220 ? "mt-4 font-display text-xl leading-[1.75] sm:text-2xl sm:leading-[1.75]" : "mt-4 font-display text-2xl leading-[1.6] sm:text-[2.1rem] sm:leading-[1.55]"}>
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
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <QuoteActions q={q} locale={locale} labels={L} open={false} wide />
            <ShareLinks url={`${site.url}${path}`} text={`“${short(q.text, 200)}” — ${q.author}`} labels={{ copyLink: L.copyLink, linkCopied: L.linkCopied }} />
          </div>
        </figure>
      </PageHero>

      <div className="flex flex-col gap-10 pt-6">
        {byAuthor.length > 0 && (
          <Rail className="mx-auto w-full max-w-6xl px-4" title={L.byAuthor.replace("{author}", q.author)} labels={labels} all={{ href: quotesHref(locale, { author: q.author }), label: t.ui.viewAll }}>
            {byAuthor.map((r) => (
              <QuoteCard key={r.id} q={r} locale={locale} labels={L} clamp className={railItem} />
            ))}
          </Rail>
        )}
        {onTopic.length > 0 && (
          <Rail className="mx-auto w-full max-w-6xl px-4" title={L.related} labels={labels} all={{ href: quotesHref(locale, { cat: q.categorySlug }), label: t.ui.viewAll }}>
            {onTopic.map((r, i) => (
              <QuoteCard key={r.id} q={r} locale={locale} labels={L} clamp dark={i % 5 === 2} className={railItem} />
            ))}
          </Rail>
        )}
      </div>
    </QuoteStateProvider>
  );
}
