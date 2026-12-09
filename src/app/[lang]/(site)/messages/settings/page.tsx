import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MessageSettings } from "@/components/messages/message-ui";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getMessagesFrom, listBlocked } from "@/lib/messages";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MessageSettingsPage({ params }: PageProps<"/[lang]/messages/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/messages/settings"));
  const t = getDict(lang);
  const L = t.messages;
  const [value, blocked] = await Promise.all([getMessagesFrom(user.id), listBlocked(user.id)]);
  return (
    <>
      <PageHero title={L.settings} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/messages") }, { label: L.settings }]} />
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-7">
          <MessageSettings value={value} blocked={blocked.map((b) => ({ id: b.id, name: b.name }))} locale={lang} L={L} />
        </div>
      </div>
    </>
  );
}
