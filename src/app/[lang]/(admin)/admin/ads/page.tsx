import { MousePointerClick, Eye, Megaphone, Percent } from "@/components/icons";
import { notFound } from "next/navigation";

import { AdRowActions } from "@/components/admin/ads/ad-row-actions";
import { AdSettingsForm } from "@/components/admin/ads/ad-settings-form";
import { AdminHeader, Badge, Card, Empty, Stat, btnPrimary } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { adReport, getAdSettings, listAdCampaigns } from "@/lib/ads";
import { AD_SLOTS, isAdSlot } from "@/lib/ads/core";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Ads" };

const pct = (c: number, i: number) => (i > 0 ? `${((c / i) * 100).toFixed(2)}%` : "—");
const num = (n: number) => n.toLocaleString("en-US");

/** Ads: switches and partners, every campaign with its last week, and 30-day numbers per place. */
export default async function AdsAdmin({ params }: PageProps<"/[lang]/admin/ads">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [settings, campaigns, report] = await Promise.all([getAdSettings(), listAdCampaigns(), adReport(30)]);
  const base = `/${lang}/admin/ads`;
  const total = report.byDay.reduce((s, d) => ({ i: s.i + d.i, c: s.c + d.c }), { i: 0, c: 0 });
  const live = campaigns.filter((c) => c.status === "active").length;
  const peak = Math.max(1, ...report.byDay.map((d) => d.i));
  return (
    <>
      <AdminHeader
        title="Ads"
        text="Your own banners and partner networks (Google AdSense, Ad Manager) in fixed places of the site. Never shown while answering an exam, signing in, paying or in the admin. Counts reach this page every few hours."
        action={
          <Link href={`${base}/new`} className={btnPrimary}>
            New campaign
          </Link>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<Megaphone className="size-5" />} label="Running campaigns" value={num(live)} tint="tint-violet" />
        <Stat icon={<Eye className="size-5" />} label="Impressions, 30 days" value={num(total.i)} tint="tint-blue" />
        <Stat icon={<MousePointerClick className="size-5" />} label="Clicks, 30 days" value={num(total.c)} tint="tint-green" />
        <Stat icon={<Percent className="size-5" />} label="Click rate" value={pct(total.c, total.i)} tint="tint-amber" />
      </div>

      {!settings.enabled && (
        <p className="mb-6 rounded-2xl bg-warning-soft p-4 text-sm">
          Ads are <b>off</b> for the whole site. Campaigns can be prepared; nothing shows until you turn ads on below.
        </p>
      )}

      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">Campaigns</h2>
        {campaigns.length === 0 ? (
          <Empty>No campaigns yet. Start with your own banner or connect AdSense below.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {campaigns.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <Link href={`${base}/${c.id}`} className="hover:underline">
                      {c.name}
                    </Link>
                    <Badge value={c.status} />
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{c.kind}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {c.advertiser ? `${c.advertiser} · ` : ""}
                    {c.slots.map((s) => (isAdSlot(s) ? AD_SLOTS[s].label : s)).join(", ")} · priority {c.priority} · weight {c.weight}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    7 days: {num(c.week.i)} impressions · {num(c.week.c)} clicks · {pct(c.week.c, c.week.i)} — all time {num(c.impressions)} / {num(c.clicks)}
                  </p>
                </div>
                <AdRowActions id={c.id} status={c.status} editHref={`${base}/${c.id}`} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mb-6 grid gap-6 items-start lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Last 30 days</h2>
          {report.byDay.length === 0 ? (
            <Empty>No impressions yet.</Empty>
          ) : (
            <ul className="flex h-40 items-end gap-1" aria-label="Impressions per day">
              {report.byDay.map((d) => (
                <li key={d.day} title={`${d.day}: ${num(d.i)} impressions, ${num(d.c)} clicks`} className="flex-1 rounded-t bg-foreground/70" style={{ height: `${Math.max(3, (d.i / peak) * 100)}%` }} />
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">By place, 30 days</h2>
          <ul className="flex flex-col gap-1.5 text-sm">
            {Object.entries(AD_SLOTS).map(([k, v]) => {
              const r = report.bySlot.find((x) => x.slot === k);
              return (
                <li key={k} className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2">
                  <span className="min-w-0 truncate">
                    {v.label}
                    {settings.offSlots.includes(k) && <span className="ml-2 text-xs text-danger">off</span>}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {num(r?.i ?? 0)} · {num(r?.c ?? 0)} · {pct(r?.c ?? 0, r?.i ?? 0)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="mb-1 font-semibold">Settings and partners</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Site-wide switches, which places may show ads, and the ad networks. <code>/ads.txt</code> is built from these.
        </p>
        <AdSettingsForm settings={settings} slots={Object.entries(AD_SLOTS).map(([key, v]) => ({ key, ...v }))} />
      </Card>
    </>
  );
}
