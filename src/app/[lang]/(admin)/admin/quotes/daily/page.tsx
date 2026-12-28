import { notFound } from "next/navigation";

import { QuoteTabs } from "@/components/admin/quotes/quote-tabs";
import { DayForm, Unplan } from "@/components/admin/quotes/forms";
import { AdminHeader, Badge, btnGhost, Card, Empty, input } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { plannedDays, quoteList } from "@/lib/quotes/admin";
import { dhakaToday } from "@/lib/quotes/days";

export const metadata = { title: "Quote of the day" };

export default async function QuoteDaily({ params, searchParams }: PageProps<"/[lang]/admin/quotes/daily">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const s = await searchParams;
  const q = sp(s, "q");
  const [days, found] = await Promise.all([plannedDays(), q ? quoteList({ q, status: "published" }, 1).then((r) => r.rows.slice(0, 10)) : []]);
  const today = dhakaToday();
  return (
    <>
      <AdminHeader title="Quote of the day" text="A day nobody chose takes the quote that has waited longest, checked sources first." tabs={<QuoteTabs lang={lang} on="/daily" />} />
      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">Choose one for a day</h2>
        <form method="get" className="flex gap-2"><input name="q" defaultValue={q} placeholder="Find a published quote: words, author or source" aria-label="Find a quote" className={input} /><button className={btnGhost}>Find</button></form>
        {q && found.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No published quote has that.</p>}
        <ul className="mt-2 flex flex-col divide-y divide-border">
          {found.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 py-4 text-sm">
              <p>“{r.text}” <span className="text-muted-foreground">— {r.author}</span></p>
              <DayForm quoteId={r.id} locale={r.locale} min={dhakaToday(new Date().getTime() + 86_400_000)} />
            </li>
          ))}
        </ul>
      </Card>
      {days.length === 0 ? <Empty>Nothing is set yet. The next days are chosen when somebody opens the quotes.</Empty> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {days.map((d) => (
            <li key={d.day + d.locale} className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-sm shadow-soft">
              <p className="flex items-center gap-2"><b className="tabular-nums">{d.day}</b> <span className="text-muted-foreground">{d.locale === "bn" ? "Bangla" : "English"}</span> <Badge value={d.planned ? "published" : "draft"}>{d.planned ? "chosen" : "by turn"}</Badge>{d.day === today && <Badge value="open">today</Badge>}</p>
              <p>“{d.text}” <span className="text-muted-foreground">— {d.author}</span></p>
              <div className="mt-auto flex items-center gap-3">{d.planned && d.day > today && <Unplan day={d.day} locale={d.locale} />}<Link href={`${base}?edit=${d.id}`} className="font-semibold text-primary">Edit the quote</Link></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
