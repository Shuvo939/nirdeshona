import type { Metadata } from "next";
import { MessageCircle } from "@/components/icons";

import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/messages">): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(isLocale(lang) ? lang : "bn").messages.title, robots: { index: false } };
}

/** Wide screens: the empty right pane until a conversation is picked (phones see only the list). */
export default async function MessagesPage({ params }: PageProps<"/[lang]/messages">) {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").messages;
  return (
    <div className="hidden h-full flex-col items-center justify-center gap-3 rounded-3xl bg-card p-8 text-center shadow-soft md:flex">
      <span className="grid size-16 place-items-center rounded-full bg-muted">
        <MessageCircle className="size-7" />
      </span>
      <h2 className="text-xl font-bold">{L.select}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{L.selectText}</p>
    </div>
  );
}
