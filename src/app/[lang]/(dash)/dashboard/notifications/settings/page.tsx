import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NotifyPrefsForm } from "@/components/dashboard/notify-prefs-form";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getPrefs } from "@/lib/notifications";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function NotifySettingsPage({ params }: PageProps<"/[lang]/dashboard/notifications/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/notifications/settings`);
  const t = getDict(lang);
  const prefs = await getPrefs(user.id);
  const n = t.notifyPrefs;
  return (
    <>
      <PageHero
        title={n.title}
        text={n.text}
        crumbs={[
          { label: t.nav.dashboard, href: href(lang, "/dashboard") },
          { label: t.dashboard.nav.notifications, href: href(lang, "/dashboard/notifications") },
          { label: n.open },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 pb-10">
        <NotifyPrefsForm
          prefs={prefs}
          labels={{
            kindsTitle: n.kindsTitle,
            app: n.app,
            email: n.email,
            kinds: n.kinds,
            digestTitle: n.digestTitle,
            digestText: n.digestText,
            digest: n.digest,
            remindTitle: n.remindTitle,
            remindText: n.remindText,
            remind: n.remind,
            emailOff: n.emailOff,
            emailOffText: n.emailOffText,
            save: n.save,
            saved: n.saved,
          }}
        />
      </div>
    </>
  );
}
