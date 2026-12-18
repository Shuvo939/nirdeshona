import { notFound } from "next/navigation";

import { SettingsForm, type SettingRow } from "@/components/admin/forms/settings-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getSettings, SETTING_KEYS, SETTINGS } from "@/lib/settings";

export default async function SettingsAdmin({ params }: PageProps<"/[lang]/admin/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const values = await getSettings();
  // Role capacities have their own page (Roles & capacities).
  const rows: SettingRow[] = SETTING_KEYS.filter((key) => !SETTINGS[key].role).map((key) => ({ key, ...SETTINGS[key], value: values[key] }));
  return (
    <>
      <AdminHeader
        title="Settings"
        text="Limits that keep the site calm, how many points each activity earns, and what earns the activity badges. Changes apply within a minute. Points totals on the leaderboard update at the next refresh (every few hours); a member's own page shows new weights at once."
      />
      <Card>
        <SettingsForm rows={rows} />
      </Card>
    </>
  );
}
