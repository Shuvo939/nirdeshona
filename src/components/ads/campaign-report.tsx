import { Eye, MonitorSmartphone, MousePointerClick, Percent, PlayCircle, Users } from "@/components/icons";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { AD_SLOTS, isAdSlot, RANGES } from "@/lib/ads/core";
export { rangeOf } from "@/lib/ads/core";
import type { campaignReport } from "@/lib/ads";
import { cn } from "@/lib/utils";

type Report = Awaited<ReturnType<typeof campaignReport>>;

const num = (n: number) => n.toLocaleString("en-US");
const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(2)}%` : "—");

/**
 * One campaign's numbers, for the admin and for the advertiser's private link: totals, a day-by-day
 * chart, places, screens and audience, and video plays. Server-rendered; no viewer data in it.
 */
export function CampaignReport({ r, days, rangeHref, csvHref, video }: { r: Report; days: number; rangeHref: (d: number) => string; csvHref: string; video: boolean }) {
  const t = r.total;
  const peak = Math.max(1, ...r.byDay.map((d) => d.i));
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Period" className="flex gap-1 rounded-full bg-muted p-1">
          {RANGES.map((d) => (
            <Link key={d} href={rangeHref(d)} aria-current={d === days ? "page" : undefined} className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold", d === days ? "bg-card shadow-soft" : "text-muted-foreground")}>
              {d ? `${d} days` : "All time"}
            </Link>
          ))}
        </nav>
        <a href={csvHref} className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">
          Download CSV
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Eye className="size-5" />} label="Impressions" value={num(t.i)} />
        <Kpi icon={<MousePointerClick className="size-5" />} label="Clicks" value={num(t.c)} />
        <Kpi icon={<Percent className="size-5" />} label="Click rate" value={pct(t.c, t.i)} />
        {video ? <Kpi icon={<PlayCircle className="size-5" />} label="Watched to the end" value={`${num(t.vc)} · ${pct(t.vc, t.vs)}`} /> : <Kpi icon={<Users className="size-5" />} label="Seen by members" value={pct(t.members, t.i)} />}
      </div>

      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <h2 className="mb-3 font-semibold">Day by day</h2>
        {r.byDay.length === 0 ? (
          <p className="text-sm text-muted-foreground">No impressions in this period yet.</p>
        ) : (
          <>
            <ul className="flex h-44 items-end gap-[3px]" aria-label="Impressions and clicks per day">
              {r.byDay.map((d) => (
                <li key={d.day} title={`${d.day}: ${num(d.i)} impressions, ${num(d.c)} clicks`} className="relative flex h-full flex-1 items-end">
                  <span className="block w-full rounded-t bg-foreground/70" style={{ height: `${Math.max(2, (d.i / peak) * 100)}%` }} />
                  {d.c > 0 && <span className="absolute bottom-0 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-accent" style={{ bottom: `${Math.min(98, (d.c / Math.max(1, d.i)) * 100 * 5)}%` }} />}
                </li>
              ))}
            </ul>
            <p className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{r.byDay[0]!.day}</span>
              <span>Bars: impressions · dots: click rate</span>
              <span>{r.byDay[r.byDay.length - 1]!.day}</span>
            </p>
          </>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-3 font-semibold">By place</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Place</th>
                <th className="pb-2 text-right font-medium">Impr.</th>
                <th className="pb-2 text-right font-medium">Clicks</th>
                <th className="pb-2 text-right font-medium">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {r.bySlot.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-2 text-muted-foreground">
                    —
                  </td>
                </tr>
              ) : (
                r.bySlot
                  .sort((a, b) => b.i - a.i)
                  .map((x) => (
                    <tr key={x.slot}>
                      <td className="py-2">{isAdSlot(x.slot) ? AD_SLOTS[x.slot].label : x.slot}</td>
                      <td className="py-2 text-right tabular-nums">{num(x.i)}</td>
                      <td className="py-2 text-right tabular-nums">{num(x.c)}</td>
                      <td className="py-2 text-right tabular-nums">{pct(x.c, x.i)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </section>
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <MonitorSmartphone className="size-4" /> Who saw it
          </h2>
          <Split label="Phones" a={t.mobile} total={t.i} />
          <Split label="Laptops and desktops" a={t.desktop} total={t.i} />
          <Split label="Signed-in members" a={t.members} total={t.i} />
          <Split label="Visitors (not signed in)" a={t.guests} total={t.i} />
          {video && (
            <>
              <Split label="Videos started (of impressions)" a={t.vs} total={t.i} />
              <Split label="Watched to the end (of started)" a={t.vc} total={t.vs} />
            </>
          )}
        </section>
      </div>
      <p className="text-xs text-muted-foreground">
        An impression is counted when at least half the ad was on screen for a second. Numbers arrive every few hours; today&apos;s may still grow. Nothing about the people who saw the ad is stored.
      </p>
    </div>
  );
}

function Kpi({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-xl font-bold tabular-nums">{value}</span>
        <span className="block text-xs text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}

function Split({ label, a, total }: { label: string; a: number; total: number }) {
  const p = total > 0 ? Math.round((a / total) * 100) : 0;
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {num(a)} · {p}%
        </span>
      </div>
      <span className="block h-2 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${p}%` }} />
      </span>
    </div>
  );
}
