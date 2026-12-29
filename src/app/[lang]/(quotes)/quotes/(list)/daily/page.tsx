import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DailyHour } from "@/components/quotes/daily-hour";
import { DayList } from "@/components/quotes/day-list";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dailyQuotes, dayArchive } from "@/lib/quotes/daily";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/daily">): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const L = getDict(locale).quotes;
  return { title: `${L.daily} · ${L.space.name}`, description: L.day.text, alternates: { canonical: absoluteUrl(locale, "/quotes/daily"), languages: { bn: "/bn/quotes/daily", en: "/en/quotes/daily" } } };
}

/** The quote of the day: a reminder at the hour the reader picks, and every earlier day. */
export default async function DailyPage({ params }: PageProps<"/[lang]/quotes/daily">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).quotes;
  // The coming days are in the page too, so a cached copy still shows today.
  const [near, past] = await Promise.all([dailyQuotes(lang).catch(() => []), dayArchive(lang).catch(() => [])]);
  const days = [...near, ...past.filter((p) => !near.some((n) => n.day === p.day))].sort((a, b) => b.day.localeCompare(a.day));
  return (
    <QuotesFrame locale={lang} title={L.daily} text={L.day.text} big>
      <div className="flex flex-col gap-2 sm:gap-4">
        <DailyHour locale={lang} labels={L} />
        <DayList locale={lang} days={days} labels={L} />
      </div>
    </QuotesFrame>
  );
}
