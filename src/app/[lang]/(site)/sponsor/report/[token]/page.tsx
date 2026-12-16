import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CampaignReport, rangeOf } from "@/components/ads/campaign-report";
import { PageHero } from "@/components/ui/page-hero";
import { campaignByToken, campaignReport } from "@/lib/ads";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { title: "Campaign report", robots: { index: false, follow: false } };

/** The advertiser's read-only report (a private link from the admin; no sign-in). English, like the admin. */
export default async function SponsorReport({ params, searchParams }: PageProps<"/[lang]/sponsor/report/[token]">) {
  const { lang, token } = await params;
  if (!isLocale(lang)) notFound();
  const c = await campaignByToken(token);
  if (!c) notFound();
  const days = rangeOf((await searchParams).days);
  const r = await campaignReport(c.id, days);
  const base = `/${lang}/sponsor/report/${token}`;
  return (
    <>
      <PageHero title={c.name} text={`${c.advertiser ? `${c.advertiser} · ` : ""}Campaign report on Nirdeshona${c.startsAt ? ` · from ${c.startsAt.toISOString().slice(0, 10)}` : ""}${c.endsAt ? ` to ${c.endsAt.toISOString().slice(0, 10)}` : ""}`} />
      <div className="mx-auto max-w-5xl px-3 pb-10 sm:px-4">
        <CampaignReport r={r} days={days} rangeHref={(d) => `${base}?days=${d}`} csvHref={`/api/ads/report?t=${token}&days=${days}`} video={c.kind === "video" || (c.kind === "rich" && c.creative.media === "video")} />
      </div>
    </>
  );
}
