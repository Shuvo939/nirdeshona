import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Settings2 } from "lucide-react";

import { NotificationList } from "@/components/dashboard/notification-list";
import { HeroAction, PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/community/notify";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function NotificationsPage({ params }: PageProps<"/[lang]/dashboard/notifications">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/notifications`);
  const t = getDict(lang);
  const rows = await listNotifications(user.id, 200).catch(() => []);
  return (
    <>
      <PageHero
        title={t.dashboard.notifications}
        text={t.dashboard.pages.notificationsText}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.notifications }]}
        actions={<HeroAction href={href(lang, "/dashboard/notifications/settings")} icon={<Settings2 className="size-[18px]" aria-hidden />} label={t.notifyPrefs.open} />}
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        <NotificationList
          locale={lang}
          today={new Date(requestTime() + 6 * 3_600_000).toISOString().slice(0, 10)}
          labels={{
            all: t.dashboard.pages.all,
            unread: t.dashboard.pages.unread,
            markAll: t.community.markAllRead,
            markAllText: t.community.bellAllText,
            empty: t.dashboard.noNotifications,
            markRead: t.dashboard.pages.markRead,
            remove: t.dashboard.pages.remove,
            removeOne: t.dashboard.pages.removeOne,
            removeMany: t.dashboard.pages.removeMany,
            today: t.dashboard.pages.today,
            yesterday: t.dashboard.pages.yesterday,
            earlier: t.dashboard.pages.earlier,
            kinds: t.dashboard.pages.kinds,
          }}
          items={rows.map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, read: !!n.readAt, createdAt: n.createdAt.toISOString() }))}
        />
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}
