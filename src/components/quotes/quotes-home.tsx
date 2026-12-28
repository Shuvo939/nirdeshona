import { DailyQuote } from "@/components/quotes/daily-quote";
import { QuotesExplorer } from "@/components/quotes/quotes-explorer";
import { CalendarDays, CircleHelp, Plus } from "@/components/icons";
import { EmptyArt } from "@/components/illustrations/art";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dailyQuotes } from "@/lib/quotes/daily";
import { browseQuotes, quoteAuthors, quoteTagNames } from "@/lib/quotes/queries";

import { href } from "@/lib/utils";

import { QuotesFrame, quoteTopics } from "./quotes-frame";

const PAGE = 12;

/**
 * The quotes feed: the home (today's quote large, then a mix that changes every day), every quote
 * (newest first), or one topic. Search, filters and order stand above the cards.
 */
export async function QuotesHome({ locale, view, topic }: { locale: Locale; view: "home" | "all"; topic?: { slug: string; name: string; text: string | null } }) {
  const t = getDict(locale);
  const L = t.quotes;
  const home = view === "home";
  // The page is rebuilt once a day; the same seed pages on through the same mix.
  const seed = `d${Math.floor(new Date().getTime() / 86_400_000)}`;
  const [first, daily, topics, authors, tags] = await Promise.all([
    browseQuotes({ locale, sort: home ? "random" : "latest", seed, categorySlug: topic?.slug, limit: PAGE + 1 }).catch(() => []),
    home ? dailyQuotes(locale).catch(() => []) : [],
    quoteTopics(locale),
    quoteAuthors(locale, 12).catch(() => []),
    quoteTagNames(locale).catch(() => []),
  ]);
  return (
    <QuotesFrame locale={locale} big={daily.length > 0} title={topic?.name ?? (home ? undefined : L.allQuotes)} text={topic ? topic.text : L.space.tagline}>
      {home && <h1 className="sr-only">{L.space.name}</h1>}
      {first.length === 0 && !daily.length ? (
        <EmptyArt title={t.section.emptyTitle} text={t.section.empty} />
      ) : (
        <div className="flex flex-col gap-2 sm:gap-4">
          {daily.length > 0 && <DailyQuote locale={locale} days={daily} labels={L} />}
          {/* The side menu has these on computers. */}
          {home && (
            <nav aria-label={L.more} className="no-scrollbar flex gap-2 overflow-x-auto py-1 max-sm:px-3 lg:hidden">
              {[
                { to: "/quotes/daily", Icon: CalendarDays, text: L.day.archive },
                { to: "/quotes/quiz", Icon: CircleHelp, text: L.quiz.title },
                { to: "/quotes/new", Icon: Plus, text: L.send.link },
              ].map(({ to, Icon, text }) => (
                <Link key={to} href={href(locale, to)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold">
                  <Icon className="size-4" /> {text}
                </Link>
              ))}
            </nav>
          )}
          <QuotesExplorer locale={locale} home={home} seed={seed} initial={first.slice(0, PAGE)} initialMore={first.length > PAGE} initialCat={topic?.slug ?? null} topics={topics} authors={authors} tags={tags} labels={L} />
        </div>
      )}
    </QuotesFrame>
  );
}
