import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NotificationList } from "@/components/dashboard/notification-list";
import { PageHero } from "@/components/ui/page-hero";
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
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        <NotificationList
          locale={lang}
          labels={{ all: t.dashboard.pages.all, unread: t.dashboard.pages.unread, markAll: t.community.markAllRead, empty: t.dashboard.noNotifications }}
          items={rows.map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, read: !!n.readAt, createdAt: n.createdAt.toISOString() }))}
        />
      </div>
    </>
  );
}
