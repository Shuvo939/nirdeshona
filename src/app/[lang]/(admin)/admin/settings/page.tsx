import { notFound } from "next/navigation";

import { SettingsForm, type SettingRow } from "@/components/admin/forms/settings-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getSettings, SETTING_KEYS, SETTINGS } from "@/lib/settings";

export const metadata = { title: "Settings" };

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
        text="Site limits, points and badges, AI budgets and question-bank targets. Changes apply within a minute; leaderboard totals follow at the next refresh (every few hours)."
      />
      <Card>
        <SettingsForm rows={rows} />
      </Card>
    </>
  );
}
