import type { ThreadCardLabels } from "@/components/feed/thread-card";
import type { Dict } from "@/lib/i18n/dict";

/** The post and question card's labels from the dictionary (server side; the card is a client component). */
export function threadCardLabels(t: Dict): ThreadCardLabels {
  return t.feed.card;
}
