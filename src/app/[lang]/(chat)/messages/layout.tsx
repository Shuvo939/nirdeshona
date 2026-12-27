import { notFound } from "next/navigation";

import { ChatList } from "@/components/messages/chat-list";
import { PhoneChat } from "@/components/messages/phone-chat";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { listConversations } from "@/lib/messages";
import { href } from "@/lib/utils";

/**
 * Computers: two panes like a chat app, conversations on the left, the open one on the right. Phones
 * have no such page: the same chat opens as the popup over the page before (PhoneChat, proxy.ts).
 */
export default async function MessagesLayout({ children, params }: LayoutProps<"/[lang]/messages">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/messages"));
  const L = getDict(lang).messages;
  const list = await listConversations(user.id);
  const items = list.map((c) => ({ ...c, lastAt: c.lastAt.toISOString() }));

  return (
    <>
      <PhoneChat locale={lang} />
      <div className="mx-auto hidden h-[calc(100dvh-4rem-1px)] w-full max-w-7xl gap-4 p-4 md:flex lg:h-[calc(100dvh-4.5rem-1px)]">
        <aside className="flex min-h-0 w-[22rem] shrink-0 flex-col overflow-hidden rounded-3xl bg-card shadow-soft lg:w-[24rem]">
          <ChatList initial={items} locale={lang} L={L} />
        </aside>
        <section className="flex min-w-0 flex-1 flex-col">{children}</section>
      </div>
    </>
  );
}
