import { notFound } from "next/navigation";

import { AdCampaignForm } from "@/components/admin/ads/ad-campaign-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { getAdCampaign, getAdSettings } from "@/lib/ads";
import { AD_SLOTS } from "@/lib/ads/core";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit ad" };

/** New campaign (/admin/ads/new) or edit one. */
export default async function AdCampaignPage({ params }: PageProps<"/[lang]/admin/ads/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [c, settings] = await Promise.all([isNew ? Promise.resolve(null) : getAdCampaign(id), getAdSettings()]);
  if (!isNew && !c) notFound();
  const base = `/${lang}/admin/ads`;
  return (
    <>
      <AdminHeader
        title={c ? `Edit “${c.name}”` : "New campaign"}
        text="What to show, where, to whom and how often. A higher priority wins a place; campaigns with the same priority share it by weight."
        action={
          <Link href={base} className="text-sm font-semibold text-primary">
            ← All campaigns
          </Link>
        }
      />
      <Card>
        <AdCampaignForm
          campaign={c ? { ...c, startsAt: c.startsAt?.toISOString() ?? null, endsAt: c.endsAt?.toISOString() ?? null } : null}
          slots={Object.entries(AD_SLOTS).map(([key, v]) => ({ key, label: v.label }))}
          adsense={!!settings.adsenseClient}
          base={base}
        />
      </Card>
    </>
  );
}
