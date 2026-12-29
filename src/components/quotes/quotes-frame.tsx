import { cache, type ReactNode } from "react";

import { CommunityFrame } from "@/components/social/frame";
import { CircleHelp, Plus } from "@/components/icons";
import Link from "@/components/ui/link";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { formatNumber, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dailyQuotes } from "@/lib/quotes/daily";
import { authorsByDay, browseQuotes, quoteAuthors } from "@/lib/quotes/queries";
import { cn, href } from "@/lib/utils";

import { QuoteStateProvider } from "./quote-state";
import { AuthorFace } from "./author-face";
import { AuthorsToday } from "./authors-today";
import { DailyCard } from "./daily-quote";
import { SetLinks } from "./my-sets";
import { quoteHref } from "./quote-item";
import { TopicLinks } from "./topic-links";

/** Topics with at least one quote, most first. Read once for a page. */
export const quoteTopics = cache(async (locale: Locale) => {
  const section = await getSection("quotes").catch(() => null);
  if (!section?.isActive) return [];
  const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, locale)]);
  return categories.map((c) => ({ slug: c.slug, name: pick(c, "name", locale), n: counts.get(c.id) ?? 0 })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n);
});

/** Yesterday and the next eight days in Dhaka, as "MM-DD". */
const nearDays = () => Array.from({ length: 10 }, (_, i) => new Date(new Date().getTime() + 6 * 3_600_000 + (i - 1) * 86_400_000).toISOString().slice(5, 10));

const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";

/**
 * Every quotes page inside the community's frame: topics under the menu at the left; today's quote,
 * popular quotes and authors at the right. `big`: today's quote already stands in the middle.
 */
export async function QuotesFrame({ locale, title, text, big, slim, children }: { locale: Locale; title?: string; text?: string | null; big?: boolean; /** Phones: the tabs and chips already say where this is, so the first quote takes the place of the title. */ slim?: boolean; children: ReactNode }) {
  const t = getDict(locale);
  const L = t.quotes;
  const { reactionsTitle, all, noReactions, loadError, close, staff, reactions, chooseReaction } = t.community;
  const names = { reactionsTitle, all, noReactions, loadError, close, staff, reactions, chooseReaction };
  // The page may be a day or more old when it is read: the browser picks today out of the coming days.
  const [topics, daily, popular, authors, days] = await Promise.all([
    quoteTopics(locale),
    big ? [] : dailyQuotes(locale).catch(() => []),
    browseQuotes({ locale, sort: "popular", limit: 4 }).catch(() => []),
    quoteAuthors(locale, 8).catch(() => []),
    authorsByDay(nearDays()).catch(() => []),
  ]);
  const left = (
    <>
      {topics.length > 0 && (
        <div className="border-t border-border pt-3">
          <p className="mb-1 px-2.5 text-xs font-semibold text-muted-foreground">{L.topics}</p>
          <TopicLinks locale={locale} topics={topics} />
        </div>
      )}
      <SetLinks locale={locale} labels={L} />
      <Link href={href(locale, "/quotes/quiz")} className="flex h-11 items-center gap-3 rounded-xl px-2.5 text-[15px] font-medium transition hover:bg-foreground/[0.05]">
        <CircleHelp className="size-5 text-muted-foreground" /> {L.quiz.title}
      </Link>
      <Link href={href(locale, "/quotes/new")} className="flex h-11 items-center justify-center gap-2 rounded-full bg-foreground/[0.05] text-sm font-semibold transition hover:bg-foreground/10">
        <Plus className="size-4" /> {L.send.link}
      </Link>
    </>
  );
  const right = (
    <>
      {daily.length > 0 && <DailyCard locale={locale} days={daily} title={L.daily} />}
      <AuthorsToday locale={locale} authors={days} labels={L} />
      {popular.length > 0 && (
        <section className={card}>
          <h2 className="mb-1 text-base font-semibold">{L.popularTitle}</h2>
          <ul className="divide-y divide-border">
            {popular.map((q) => (
              <li key={q.id}>
                <Link href={quoteHref(locale, q)} className="group block py-2.5">
                  <span lang={q.locale} className="line-clamp-2 text-[15px] leading-relaxed group-hover:underline">
                    {q.text}
                  </span>
                  <span className="text-xs text-muted-foreground">{q.author}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {authors.length > 0 && (
        <section className={card}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{L.popularAuthors}</h2>
            <Link href={href(locale, "/quotes/authors")} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
              {L.all}
            </Link>
          </div>
          <ul className="-mx-2 flex flex-col gap-0.5">
            {authors.map((a) => (
              <li key={a.slug}>
                <Link href={href(locale, `/quotes/authors/${a.slug}`)} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] transition hover:bg-foreground/[0.05]">
                  <AuthorFace name={a.author} photo={a.photo} className="size-8 text-xs" />
                  <span className="min-w-0 flex-1 truncate">{a.author}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(a.n, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
  return (
    <CommunityFrame locale={locale} space="quotes" left={left} right={right}>
      <QuoteStateProvider loginHref={href(locale, "/login")} names={names}>
        {title && (
          <header className={cn("mb-2 sm:mb-4 sm:p-5", card, slim && "max-lg:sr-only")}>
            <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
            {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
          </header>
        )}
        {children}
      </QuoteStateProvider>
    </CommunityFrame>
  );
}

