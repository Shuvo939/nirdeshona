import { notFound } from "next/navigation";

import { AiTabs } from "@/components/admin/ai-tabs";
import { AdminHeader, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { recentAlerts } from "@/lib/ai/alerts";
import { aiCosts, labelOf, type Share } from "@/lib/ai/costs";
import { PRICES_CHECKED } from "@/lib/ai/prices";
import { TASKS, type TaskId } from "@/lib/ai/tasks";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { setting } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const metadata = { title: "AI costs" };

const nf = new Intl.NumberFormat("en");
const $ = (n: number) => (n > 0 && n < 0.01 ? "< $0.01" : `$${n.toFixed(2)}`);
const GROUP: Record<string, string> = { free: "Free members", pro: "Paid members", guest: "Visitors", staff: "Jobs started by the team", site: "The site itself" };
const PROVIDER: Record<string, string> = { gemini: "Gemini", "workers-ai": "Workers AI" };

function Split({ title, rows, name }: { title: string; rows: Share[]; name: (k: string) => string }) {
  const top = Math.max(...rows.map((r) => r.usd), 0.000001);
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nothing this month.</p>}
      <ul className="mt-3 flex flex-col gap-3 text-sm">
        {rows.map((r) => (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0">{name(r.key)}</span>
              <span className="shrink-0 tabular-nums">
                {$(r.usd)} <span className="text-muted-foreground">for {nf.format(r.calls)}</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-foreground/70" style={{ width: `${Math.max(1, (r.usd / top) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** What AI costs the site: our estimate from every logged call. Super admins only. */
export default async function AiCostsPage({ params }: PageProps<"/[lang]/admin/ai/costs">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [c, alerts, rate] = await Promise.all([aiCosts(), recentAlerts(), setting("ai.usdTaka")]);
  const taka = (n: number) => `৳${nf.format(Math.round(n * rate))}`;
  const high = Math.max(...c.days.map((d) => d.usd + d.jobs), 0.000001);
  const top = [
    { k: "Today", v: c.today },
    { k: "This month", v: c.month, sub: c.jobs > 0 ? `${$(c.jobs)} of it by jobs you started` : undefined },
    { k: "By the end of the month", v: c.forecast, sub: "at this pace" },
    { k: "Per member who used AI", v: c.perMember, sub: `${nf.format(c.members)} members this month` },
  ];
  return (
    <>
      <AdminHeader title="AI costs" text={`Our estimate at list prices (checked ${formatDate(new Date(PRICES_CHECKED), "en")}), not the bill. Members never see it.`} tabs={<AiTabs lang={lang} on="costs" />} />
      <div className="flex flex-col gap-4">
        <Card className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {top.map((t) => (
            <div key={t.k}>
              <p className="text-sm text-muted-foreground">{t.k}</p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums">{$(t.v)}</p>
              <p className="text-sm text-muted-foreground">
                {taka(t.v)}
                {t.sub && `, ${t.sub}`}
              </p>
            </div>
          ))}
        </Card>

        <Card>
          <h2 className="font-semibold">Each day</h2>
          {c.days.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No AI calls in the last 30 days.</p>
          ) : (
            <>
              <div className="mt-3 flex h-32 items-end gap-1" role="img" aria-label={`Cost of each day, the highest ${$(high)}`}>
                {c.days.map((d) => (
                  <span key={d.day} title={`${d.day}: ${$(d.usd)}${d.jobs ? `, and ${$(d.jobs)} by jobs you started` : ""}`} className="flex h-full max-w-8 flex-1 flex-col justify-end">
                    {d.jobs > 0 && <span className="block rounded-t bg-foreground/25" style={{ height: `${(d.jobs / high) * 100}%` }} />}
                    <span className={cn("block min-h-0.5 bg-foreground/75", !d.jobs && "rounded-t")} style={{ height: `${(d.usd / high) * 100}%` }} />
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {c.days[0].day} to {c.days.at(-1)!.day}. Light: jobs started by the team.
              </p>
            </>
          )}
        </Card>

        <div className="grid gap-4 lg:grid-cols-3">
          <Split title="By job" rows={c.features} name={labelOf} />
          <Split title="By who asked" rows={c.groups} name={(k) => GROUP[k] ?? k} />
          <Split title="By provider" rows={c.providers} name={(k) => PROVIDER[k] ?? k} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="font-semibold">Members who cost the most this month</h2>
            {c.people.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nobody yet.</p>}
            <ol className="mt-2 divide-y divide-border text-sm">
              {c.people.map((p) => (
                <li key={p.id} className="flex items-baseline justify-between gap-3 py-2">
                  <Link href={`/${lang}/admin/users/${encodeURIComponent(p.id)}`} className="min-w-0 truncate font-medium underline-offset-4 hover:underline">
                    {p.name}
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    {$(p.usd)} <span className="text-muted-foreground">for {nf.format(p.calls)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <h2 className="font-semibold">Most expensive calls this month</h2>
            {c.big.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nothing yet.</p>}
            <ol className="mt-2 divide-y divide-border text-sm">
              {c.big.map((b, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="min-w-0">
                    {labelOf(b.feature)}
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(new Date(b.at), "en", true)}, {nf.format(b.input)} tokens in, {nf.format(b.output)} out
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">${b.usd.toFixed(4)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <Card>
          <h2 className="font-semibold">Length of the answers</h2>
          <p className="mt-1 text-sm text-muted-foreground">Last 30 days. A good ceiling is 30% above what 95 of 100 calls use. An answer that is cut off is asked again once with twice the room, which costs double.</p>
          {c.tokens.length === 0 ? (
            <div className="mt-3">
              <Empty>No calls yet.</Empty>
            </div>
          ) : (
            <div className="-mx-1 mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    {["Job", "Calls", "95 of 100 send", "95 of 100 write", "Ceiling", "Cut off"].map((h, i) => (
                      <th key={h} className={cn("px-1 py-1.5 font-medium", i > 0 && "text-right")}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.tokens.map((t) => {
                    const max = Object.hasOwn(TASKS, t.feature) ? TASKS[t.feature as TaskId].maxOutputTokens : null;
                    return (
                      <tr key={t.feature} className="border-t border-border tabular-nums">
                        <td className="px-1 py-1.5">{labelOf(t.feature)}</td>
                        <td className="px-1 py-1.5 text-right">{nf.format(t.n)}</td>
                        <td className="px-1 py-1.5 text-right">{t.input == null ? "" : nf.format(t.input)}</td>
                        <td className="px-1 py-1.5 text-right">{t.output == null ? "" : nf.format(t.output)}</td>
                        <td className="px-1 py-1.5 text-right">{max && nf.format(max)}</td>
                        <td className={cn("px-1 py-1.5 text-right", t.cut / t.n > 0.02 && "font-semibold text-danger")}>{nf.format(t.cut)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">Alerts</h2>
            <Link href={`/${lang}/admin/settings`} className="text-sm font-semibold underline">
              When to tell me
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Sent by e-mail and to the bell, once each. An alert never stops anything.</p>
          {alerts.length === 0 && <p className="mt-3 text-sm">None so far.</p>}
          <ul className="mt-2 divide-y divide-border text-sm">
            {alerts.map((a) => (
              <li key={a.key} className="py-2.5">
                <p className="font-medium">{a.title}</p>
                <p className="text-muted-foreground">
                  {formatDate(a.at, "en", true)}. {a.body}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
