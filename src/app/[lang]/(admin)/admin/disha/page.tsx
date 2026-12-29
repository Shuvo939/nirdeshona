import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { qs, sp } from "@/lib/admin/params";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { dishaCost, dishaOverview, dishaStore, RANGES, SOURCES, type SourceKey } from "@/lib/help/disha-admin";
import { learnedCounts, unansweredQuestions } from "@/lib/help/learned";
import { reportCounts } from "@/lib/help/reports";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Disha" };

const n = (v: number) => v.toLocaleString("en-US");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);

/** How Disha is doing: every number opens its list. */
export default async function DishaOverview({ params, searchParams }: PageProps<"/[lang]/admin/disha">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const s = await searchParams;
  const days = RANGES.find((d) => d === Number(sp(s, "days"))) ?? 7;
  const owner = roleAtLeast(me.role, "super_admin");
  const [{ current: c, before: b }, reports, learned, open, cost, store] = await Promise.all([dishaOverview(days), reportCounts(), learnedCounts(), unansweredQuestions(5), owner ? dishaCost(days) : null, dishaStore()]);
  const base = `/${lang}/admin/disha`;
  const list = (f: Record<string, string>) => qs(`${base}/questions`, { days: String(days), ...f });
  const happy = pct(c.up, c.rated);
  const was = pct(b.up, b.rated);
  const change = (now: number, old: number) => (old ? `${now >= old ? "+" : ""}${Math.round(((now - old) / old) * 100)}% on the time before` : "nothing before to compare with");
  const tiles: { label: string; value: string; note: string; href: string }[] = [
    { label: "Questions", value: n(c.n), note: change(c.n, b.n), href: list({}) },
    { label: "Found it helpful", value: happy === null ? "no votes" : `${happy}%`, note: `${n(c.rated)} votes${was === null ? "" : `, ${was}% before`}`, href: list({ rating: "down" }) },
    { label: "No answer", value: n(c.sources.none), note: change(c.sources.none, b.sources.none), href: list({ source: "none" }) },
    { label: "Open reports", value: n(reports.open), note: reports.severe ? `${reports.severe} harmful` : "none harmful", href: `${base}/reports` },
    { label: "Average time", value: `${(c.ms / 1000).toFixed(1)} s`, note: b.n ? `${(b.ms / 1000).toFixed(1)} s before` : "nothing before to compare with", href: list({}) },
    ...(cost === null ? [] : [{ label: "AI cost, estimated", value: `$${cost.toFixed(2)}`, note: "help and study answers", href: `/${lang}/admin/usage` }]),
  ];
  const bar = (v: number, of: number) => (
    <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-foreground" style={{ width: `${of ? Math.max(v ? 2 : 0, (v / of) * 100) : 0}%` }} />
    </span>
  );
  return (
    <>
      <AdminHeader
        title="Disha"
        text="What people ask, where the answers come from, and whether they help."
        tabs={<AdminTabs label="Time" items={RANGES.map((d) => ({ href: d === 7 ? base : `${base}?days=${d}`, label: d === 1 ? "Last day" : `${d} days`, active: d === days }))} />}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover">
            <span className="block text-sm text-muted-foreground">{t.label}</span>
            <span className="mt-1 block text-2xl font-bold tabular-nums">{t.value}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{t.note}</span>
          </Link>
        ))}
      </div>
      <div className="mt-4 grid gap-4 items-start lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Where answers come from</h2>
          <ul className="mt-3 flex flex-col">
            {(Object.keys(SOURCES) as SourceKey[]).map((k) => (
              <li key={k}>
                <Link href={list({ source: k })} className="grid grid-cols-[minmax(0,11rem)_1fr_3rem] items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-muted">
                  <span className="truncate">{SOURCES[k].label}</span>
                  {bar(c.sources[k], c.n)}
                  <span className="text-right tabular-nums">{n(c.sources[k])}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Topics</h2>
          {!c.topics.length && <p className="mt-3 text-sm text-muted-foreground">No questions in this time.</p>}
          <ul className="mt-3 flex flex-col">
            {c.topics.map((t) => (
              <li key={t.topic}>
                <Link href={list({ topic: t.topic })} className="grid grid-cols-[minmax(0,11rem)_1fr_3rem] items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-muted">
                  <span className="truncate capitalize">
                    {t.topic === "ict" ? "ICT" : t.topic}
                    {t.down > 0 && <span className="normal-case text-danger"> {t.down} not helpful</span>}
                  </span>
                  {bar(t.n, c.n)}
                  <span className="text-right tabular-nums">{n(t.n)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Without an answer, last 30 days</h2>
          {!open.length && <p className="mt-3 text-sm text-muted-foreground">Everything asked had an answer.</p>}
          <ul className="mt-2 divide-y divide-border text-sm">
            {open.map((q) => (
              <li key={q.locale + q.query} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">{q.query}</span>
                <span className="text-xs text-muted-foreground">{q.n} times</span>
                <Link href={qs(`${base}/knowledge/new`, { q: q.query, locale: q.locale, also: q.also.slice(0, 10).join("|") || undefined })} className="shrink-0 font-semibold underline">
                  Answer
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Knowledge</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {n(learned.live)} learned answers in use, {n(learned.hidden)} hidden, {n(learned.pending)} waiting for approval.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            In 30 days {n(store.given)} answers came from here and {n(store.asked)} from AI.{owner && store.saved !== null && ` About $${store.saved.toFixed(2)} of AI cost saved.`} Checked a second time: {n(store.checked)}, waiting for it: {n(store.waiting)}, found wrong: {n(store.failed)}.
          </p>
          {store.top.length > 0 && (
            <ul className="mt-2 divide-y divide-border text-sm">
              {store.top.map((t) => (
                <li key={t.id}>
                  <Link href={`${base}/knowledge/${t.id}`} className="flex items-center gap-3 py-2 hover:underline">
                    <span className="min-w-0 flex-1 truncate">{t.question}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">used {n(t.uses)} times</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm">
            <Link href={`${base}/knowledge`} className="font-semibold underline">
              Open knowledge
            </Link>
          </p>
        </Card>
      </div>
    </>
  );
}
