import { DailyQuote } from "@/components/quotes/daily-quote";
import { QuoteStateProvider } from "@/components/quotes/quote-state";
import { QuotesExplorer } from "@/components/quotes/quotes-explorer";
import { EmptyArt } from "@/components/illustrations/art";
import { pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { browseQuotes, dailyQuote, quoteAuthors } from "@/lib/quotes/queries";
import { href } from "@/lib/utils";

const PAGE = 12;

/**
 * The quotes section: today's quote, then the list with search, topics, authors and order.
 * Used by /quotes and /quotes/<topic> (the topic is preselected there).
 */
export async function QuotesHome({
  locale,
  categories,
  counts,
  category,
  inset,
}: {
  locale: Locale;
  categories: { id: string; slug: string; nameBn: string; nameEn: string | null }[];
  counts: Map<string, number>;
  category?: string;
  /** Already inside a padded page column. */
  inset?: boolean;
}) {
  const t = getDict(locale);
  const [first, daily, authors] = await Promise.all([
    browseQuotes({ locale, sort: "latest", categorySlug: category, limit: PAGE + 1 }).catch(() => []),
    category ? Promise.resolve(null) : dailyQuote(locale).catch(() => null),
    quoteAuthors(locale, 12).catch(() => []),
  ]);
  const topics = categories.map((c) => ({ slug: c.slug, name: pick(c, "name", locale), n: counts.get(c.id) ?? 0 })).filter((c) => c.n > 0);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(href(locale, category ? `/quotes/${category}` : "/quotes"))}`;

  if (first.length === 0 && !daily) return <div className={inset ? undefined : "mx-auto max-w-6xl px-4"}><EmptyArt title={t.section.emptyTitle} text={t.section.empty} /></div>;

  return (
    <QuoteStateProvider loginHref={loginHref}>
      <div className={inset ? "flex flex-col gap-8" : "mx-auto flex max-w-6xl flex-col gap-8 px-4"}>
        {daily && <DailyQuote locale={locale} initial={daily} labels={t.quotes} />}
        <QuotesExplorer locale={locale} initial={first.slice(0, PAGE)} initialMore={first.length > PAGE} initialCat={category ?? null} topics={topics} authors={authors} labels={t.quotes} />
      </div>
    </QuoteStateProvider>
  );
}
