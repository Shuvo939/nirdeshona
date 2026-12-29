import "server-only";

import { and, asc, desc, eq, inArray, lte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, notificationPrefs, quoteAuthors as people, quoteDays, quotes, users } from "@/lib/db/schema";
import { seasonOf } from "@/lib/feed/season";
import type { Locale } from "@/lib/i18n/config";

import { daysAround, dhakaToday, quoteDue } from "./days";
import { quotePath } from "./path";
import { cols, plain, shown, type QuoteItem } from "./queries";

/*
 * The quote of the day. Each day's quote is written down once (quote_days), so the archive never changes when
 * quotes are added: staff can choose a day ahead of time; a day nobody chose takes the quote that has
 * waited longest: a checked source first, then the best ones, and what suits the date.
 */

export type DayQuote = { day: string; quote: QuoteItem };

async function readDays(locale: Locale, days: string[]): Promise<DayQuote[]> {
  const rows = await db
    .select({ day: quoteDays.day, ...cols(locale) })
    .from(quoteDays)
    .innerJoin(quotes, eq(quotes.id, quoteDays.quoteId))
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .where(and(shown, eq(quoteDays.locale, locale), inArray(quoteDays.day, days)))
    .orderBy(asc(quoteDays.day));
  return rows.map(({ day, ...q }) => ({ day, quote: plain(q) }));
}

/** Yesterday to the day after tomorrow, choosing the days nobody chose yet. */
export async function dailyQuotes(locale: Locale): Promise<DayQuote[]> {
  const days = daysAround(-1, 2);
  let have = await readDays(locale, days);
  const missing = days.filter((d) => !have.some((x) => x.day === d));
  if (!missing.length) return have;
  for (const day of missing) {
    const fits = Object.entries(seasonOf(Date.parse(`${day}T06:00:00Z`))).filter(([, v]) => v >= 1.5).map(([k]) => sql`${k}`);
    const fit = fits.length ? sql`(case when q.tags && array[${sql.join(fits, sql`, `)}]::text[] then 2 else 1 end)` : sql`1`;
    // One statement per day: the next day sees this one's choice as just used.
    await db.execute(sql`
      insert into quote_days (day, locale, quote_id)
      select ${day}::date, ${locale}, q.id from quotes q
        left join lateral (select max(d.day) as used from quote_days d where d.quote_id = q.id and d.locale = ${locale}) u on true
      where q.status = 'published' and (q.locale = ${locale} or not exists (select 1 from quotes o where o.status = 'published' and o.locale = ${locale}))
      order by u.used asc nulls first, (q.source_state = 'checked') desc,
        coalesce((select case p.pin when 'bottom' then 0 else p.score end from feed_priority p where p.item_id = 's:' || q.id), 40) * ${fit} * (0.6 + 0.5 * ('x' || substr(md5(q.id::text || ${day}), 1, 8))::bit(32)::bigint / 4294967295.0) desc limit 1
      on conflict (day, locale) do update set quote_id = excluded.quote_id where not exists (select 1 from quotes p where p.id = quote_days.quote_id and p.status = 'published')`);
  }
  have = await readDays(locale, days);
  return have;
}

/** Earlier days, newest first. */
export async function dayArchive(locale: Locale, limit = 60): Promise<DayQuote[]> {
  const rows = await db
    .select({ day: quoteDays.day, ...cols(locale) })
    .from(quoteDays)
    .innerJoin(quotes, eq(quotes.id, quoteDays.quoteId))
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .where(and(shown, eq(quoteDays.locale, locale), lte(quoteDays.day, dhakaToday())))
    .orderBy(desc(quoteDays.day))
    .limit(limit);
  return rows.map(({ day, ...q }) => ({ day, quote: plain(q) }));
}

export async function quoteHourOf(userId: string): Promise<number | null> {
  const [r] = await db.select({ h: notificationPrefs.quoteHour }).from(notificationPrefs).where(eq(notificationPrefs.userId, userId));
  return r?.h ?? null;
}

export async function setQuoteHour(userId: string, hour: number | null) {
  await db.insert(notificationPrefs).values({ userId, quoteHour: hour }).onConflictDoUpdate({ target: notificationPrefs.userId, set: { quoteHour: hour, updatedAt: new Date() } });
}

/** The three-hourly run: today's quote for people who asked for it at this hour. Bell and push only, never e-mail. */
export async function sendDailyQuotes(now = new Date()): Promise<{ sent: number }> {
  const asked = await db
    .select({ userId: notificationPrefs.userId, hour: notificationPrefs.quoteHour, last: notificationPrefs.lastQuoteAt, locale: users.locale })
    .from(notificationPrefs)
    .innerJoin(users, eq(users.id, notificationPrefs.userId))
    .where(and(sql`${notificationPrefs.quoteHour} is not null`, eq(users.banned, false)))
    .limit(5000);
  const due = asked.filter((a) => quoteDue(a.hour, now, a.last));
  if (!due.length) return { sent: 0 };
  const today = dhakaToday(now.getTime());
  const { notify } = await import("@/lib/community/notify");
  const of = new Map<Locale, QuoteItem | undefined>();
  let sent = 0;
  for (const p of due) {
    const locale: Locale = p.locale === "en" ? "en" : "bn";
    if (!of.has(locale)) of.set(locale, (await dailyQuotes(locale)).find((d) => d.day === today)?.quote);
    const q = of.get(locale);
    if (!q) continue;
    await db.update(notificationPrefs).set({ lastQuoteAt: now }).where(eq(notificationPrefs.userId, p.userId));
    await notify(p.userId, { kind: "quote", title: `“${q.text.length > 150 ? `${q.text.slice(0, 149)}…` : q.text}”`, body: q.author, href: quotePath(q.categorySlug, q.no) }, { email: false });
    sent++;
  }
  return { sent };
}
