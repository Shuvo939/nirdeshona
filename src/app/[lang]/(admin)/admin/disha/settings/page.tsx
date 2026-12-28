import { notFound } from "next/navigation";

import { DishaSettingsForm } from "@/components/admin/forms/disha-behaviour";
import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { configHistory, liveConfig } from "@/lib/help/config";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Disha settings" };

/** Where and for whom Disha answers. Works within a minute of saving. Owner only. */
export default async function DishaSettingsPage({ params }: PageProps<"/[lang]/admin/disha/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [{ settings }, history] = await Promise.all([liveConfig(), configHistory("settings", 6)]);
  const last = history[0];
  return (
    <>
      <AdminHeader title="Disha settings" text="Where and for whom Disha answers, and what is kept. A change reaches every reader within a minute." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <DishaSettingsForm key={last?.id ?? "first"} value={settings} />
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="font-semibold">Set elsewhere</h2>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              <li>
                <Link href={`/${lang}/admin/disha/behaviour`} className="font-semibold underline">
                  Behaviour
                </Link>
                : greeting, way of speaking, closed topics
              </li>
              <li>
                <Link href={`/${lang}/admin/settings`} className="font-semibold underline">
                  Settings, Free AI use
                </Link>
                : how many AI answers one person gets in a day
              </li>
              <li>
                <Link href={`/${lang}/admin/ai`} className="font-semibold underline">
                  AI tasks
                </Link>
                : which model answers
              </li>
              <li>
                <Link href={`/${lang}/admin/plans`} className="font-semibold underline">
                  Plans
                </Link>
                : AI credits and what an answer costs
              </li>
            </ul>
          </Card>
          {last && (
            <Card>
              <h2 className="font-semibold">Changes</h2>
              <ul className="mt-2 divide-y divide-border text-sm">
                {history.map((h) => (
                  <li key={h.id} className="py-2">
                    {h.at && formatDate(h.at, "en", true)}
                    {h.by && <span className="text-muted-foreground">, {h.by}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
