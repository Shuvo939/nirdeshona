"use client";

import { useChat } from "@/components/messages/chat-dock";
import type { Dict } from "@/lib/i18n/dict";

import { DishaChat } from "./disha-chat";

/** Disha drawn in a page (messages, study) instead of a chat window; takes what a button handed over. */
export function DishaPane({ locale, labels, backHref, variant = "pane" }: { locale: "bn" | "en"; labels: Dict["help"]["agent"]; backHref?: string; variant?: "pane" | "page" }) {
  const chat = useChat();
  return <DishaChat locale={locale} labels={labels} ask={chat?.ask} onAsked={chat?.asked} variant={variant} backHref={backHref} />;
}
