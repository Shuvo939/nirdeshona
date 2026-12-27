"use client";

import { useChat } from "@/components/messages/chat-dock";
import type { Dict } from "@/lib/i18n/dict";

import { DishaChat } from "./disha-chat";

/** Disha in the right pane of the messages page (computers) instead of a chat window; takes what a button handed over. */
export function DishaPane({ locale, labels }: { locale: "bn" | "en"; labels: Dict["help"]["agent"] }) {
  const chat = useChat();
  return <DishaChat locale={locale} labels={labels} ask={chat?.ask} onAsked={chat?.asked} variant="pane" />;
}
