import type { Metadata } from "next";
import { ArrowLeft } from "@/components/icons";
import { notFound } from "next/navigation";

import { MessageSettings } from "@/components/messages/message-ui";
import Link from "@/components/ui/link";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getMessagesFrom, listBlocked } from "@/lib/messages";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Notifications, who may write, and blocked members (full screen on phones, the right pane on wide screens). */
export default async function MessageSettingsPage({ params }: PageProps<"/[lang]/messages/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/messages/settings"));
  const L = getDict(lang).messages;
  const [value, blocked] = await Promise.all([getMessagesFrom(user.id), listBlocked(user.id)]);
  return (
    <div className="fixed inset-0 z-50 flex h-dvh flex-col bg-card md:static md:z-auto md:h-full md:overflow-hidden md:rounded-3xl md:shadow-soft">
      <header className="flex items-center gap-2 border-b border-border px-2 py-2 sm:px-4">
        <Link href={href(lang, "/messages")} aria-label={L.back} className="grid size-10 place-items-center rounded-full hover:bg-muted md:hidden">
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="py-1.5 text-lg font-bold">{L.settings}</h1>
      </header>
      <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
        <div className="mx-auto max-w-xl">
          <MessageSettings value={value} blocked={blocked.map((b) => ({ id: b.id, name: b.name }))} locale={lang} L={L} />
        </div>
      </div>
    </div>
  );
}
