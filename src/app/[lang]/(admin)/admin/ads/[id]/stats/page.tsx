import { notFound } from "next/navigation";

import { AdReportLink } from "@/components/admin/ads/ad-report-link";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { CampaignReport, rangeOf } from "@/components/ads/campaign-report";
import Link from "@/components/ui/link";
import { campaignReport, getAdCampaign } from "@/lib/ads";
import { requireRole } from "@/lib/auth/session";
import { site } from "@/config/site";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Ads — stats" };

/** A campaign's own statistics, and the private link to share them with the advertiser. */
export default async function AdStatsPage({ params, searchParams }: PageProps<"/[lang]/admin/ads/[id]/stats">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  await requireRole(lang, "super_admin");
  const days = rangeOf((await searchParams).days);
  const [c, r] = await Promise.all([getAdCampaign(id), campaignReport(id, days)]);
  if (!c) notFound();
  const base = `/${lang}/admin/ads`;
  return (
    <>
      <AdminHeader
        title={`Statistics: ${c.name}`}
        text={`${c.advertiser ? `${c.advertiser} · ` : ""}${c.kind} · all time ${c.impressions.toLocaleString("en-US")} impressions, ${c.clicks.toLocaleString("en-US")} clicks`}
        action={
          <span className="flex items-center gap-3">
            <Badge value={c.status} />
            <Link href={`${base}/${id}`} className="text-sm font-semibold text-primary">
              Edit
            </Link>
            <Link href={base} className="text-sm font-semibold text-primary">
              ← All
            </Link>
          </span>
        }
      />
      <div className="mb-5">
        <AdReportLink id={id} token={c.reportToken} base={`${site.url}/${lang}/sponsor/report`} />
      </div>
      <CampaignReport r={r} days={days} rangeHref={(d) => `${base}/${id}/stats?days=${d}`} csvHref={`/api/ads/report?c=${id}&days=${days}`} video={c.kind === "video" || (c.kind === "rich" && c.creative.media === "video")} />
    </>
  );
}
