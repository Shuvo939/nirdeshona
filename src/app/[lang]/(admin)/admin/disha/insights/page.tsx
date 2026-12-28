import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Badge, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { topicLabel, type Idea } from "@/lib/help/insight-rules";
import { dishaInsights } from "@/lib/help/insights";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Disha insights" };

const n = (v: number) => v.toLocaleString("en-US");
const share = (up: number, down: number) => (up + down ? `${Math.round((up / (up + down)) * 100)}%` : "no votes");

/** What people ask over time, where they get stuck, and what to make next. Counts only: nobody can be recognised here. */
export default async function DishaInsights({ params, searchParams }: PageProps<"/[lang]/admin/disha/insights">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const days = sp(await searchParams, "days") === "30" ? 30 : 7;
  const d = await dishaInsights(days);
  const base = `/${lang}/admin/disha`;
  const most = Math.max(1, ...d.weeks.map((w) => w.n));
  const go = (i: Idea) => (i.kind === "answer" ? qs(`${base}/knowledge/new`, { q: i.q, locale: i.locale }) : i.topic ? qs(`${base}/questions`, { days: String(days), topic: i.topic }) : null);
  const span = days === 7 ? "the week before" : "the 30 days before";
  return (
    <>
      <AdminHeader
        title="Trends"
        text="What people need, where they get stuck and what is worth making next. Counts only; a question is listed only from the third time it was asked."
        tabs={<AdminTabs label="Time" items={[7, 30].map((v) => ({ href: v === 7 ? `${base}/insights` : `${base}/insights?days=${v}`, label: `${v} days`, active: v === days }))} />}
      />
      <Card>
        <h2 className="font-semibold">Worth doing next</h2>
        {!d.ideas.length ? (
          <p className="mt-2 text-sm text-muted-foreground">Nothing stands out in these {days} days.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {d.ideas.map((i) => (
              <li key={i.text} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">{i.text}</span>
                {go(i) && (
                  <Link href={go(i)!} className="shrink-0 font-semibold underline">
                    {i.kind === "answer" ? "Write" : "See questions"}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="mt-4 grid gap-4 items-start lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Questions and satisfaction, 8 weeks</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {d.weeks.map((w) => (
              <li key={w.ago} className="grid grid-cols-[6.5rem_1fr_3rem_4.5rem] items-center gap-3">
                <span className="text-muted-foreground">{w.ago === 0 ? "This week" : w.ago === 1 ? "Last week" : `${w.ago} weeks ago`}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-foreground" style={{ width: `${(w.n / most) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">{n(w.n)}</span>
                <span className="text-right text-xs text-muted-foreground">{share(w.up, w.down)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Asked more than before</h2>
          {!d.rising.length && <p className="mt-2 text-sm text-muted-foreground">No question is growing right now.</p>}
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.rising.map((r) => (
              <li key={r.locale + r.query} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  {r.query}
                  <span className="block text-xs text-muted-foreground">
                    {n(r.n)} times, {n(r.before)} in {span}
                  </span>
                </span>
                {!r.answered && <Badge value="failed">no answer</Badge>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Topics</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-1.5 font-medium">Topic</th>
                  <th className="py-1.5 text-right font-medium">Asked</th>
                  <th className="py-1.5 text-right font-medium">Before</th>
                  <th className="py-1.5 text-right font-medium">Helpful</th>
                  <th className="py-1.5 text-right font-medium">No answer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {d.topics.map((t) => (
                  <tr key={t.topic}>
                    <td className="py-2">
                      <Link href={qs(`${base}/questions`, { days: String(days), topic: t.topic })} className="hover:underline">
                        {topicLabel(t.topic)}
                      </Link>
                    </td>
                    <td className="py-2 text-right">{n(t.n)}</td>
                    <td className="py-2 text-right text-muted-foreground">{n(t.before)}</td>
                    <td className="py-2 text-right">{share(t.up, t.down)}</td>
                    <td className="py-2 text-right">{n(t.none)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">Where people get stuck</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Pages where questions had no answer or didn&apos;t help.</p>
          {!d.pages.length && <p className="mt-2 text-sm text-muted-foreground">Nowhere in particular.</p>}
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.pages.map((p) => (
              <li key={p.page} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate">{p.page === "/" ? "Home" : p.page}</span>
                <span className="tabular-nums text-muted-foreground">
                  {n(p.stuck)} of {n(p.n)}
                </span>
              </li>
            ))}
          </ul>
          <h2 className="mt-5 font-semibold">Languages</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.langs.map((l) => (
              <li key={l.locale} className="flex items-center gap-3 py-2">
                <span className="flex-1">{l.locale === "bn" ? "Bangla" : "English"}</span>
                <span className="text-muted-foreground">
                  {n(l.n)} questions, helpful {share(l.up, l.down)}, {n(l.none)} without an answer
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
