import { notFound } from "next/navigation";

import { ChatList } from "@/components/messages/chat-list";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { listConversations } from "@/lib/messages";
import { href } from "@/lib/utils";

/**
 * Two panes like a chat app: conversations on the left, the open one on the right. On phones the
 * list is the page and a conversation opens full screen over it.
 */
export default async function MessagesLayout({ children, params }: LayoutProps<"/[lang]/messages">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/messages"));
  const L = getDict(lang).messages;
  const list = await listConversations(user.id);
  const items = list.map((c) => ({ ...c, lastAt: c.lastAt.toISOString() }));

  return (
    <div className="mx-auto flex w-full max-w-7xl gap-4 md:h-[calc(100dvh-4rem-1px)] md:p-4 lg:h-[calc(100dvh-4.5rem-1px)]">
      <aside className="flex min-h-[calc(100dvh-4rem-1px)] w-full flex-col bg-card pb-20 md:min-h-0 md:w-[22rem] md:shrink-0 md:overflow-hidden md:rounded-3xl md:pb-0 md:shadow-soft lg:w-[24rem]">
        <ChatList initial={items} locale={lang} L={L} />
      </aside>
      <section className="min-w-0 md:flex md:flex-1 md:flex-col">{children}</section>
    </div>
  );
}
