"use client";

import { ActLike } from "@/components/icons";
import { ReactionButton } from "@/components/community/reaction-button";
import { ReactionIcon } from "@/components/community/reaction-icon";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import type { QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";
import { quoteSignal } from "./signals";

/** The site's reactions under a quote: tap to like, hold (or hover) for the rest. */
export function QuoteReact({ q, locale, className, word }: { q: Pick<QuoteView, "id" | "likes" | "quiet" | "categorySlug" | "authorSlug">; locale: Locale; className: string; word?: boolean }) {
  const { mine: all, likes, react, names } = useQuoteState();
  const mine = all[q.id] ?? null;
  const count = likes[q.id] ?? q.likes;
  return (
    <ReactionButton mine={mine} names={names.reactions} label={names.chooseReaction} onChoose={(k) => {
        if (k && !mine) quoteSignal("like", q);
        react(q.id, k, q.likes);
      }} className={className}>
      {mine ? <ReactionIcon type={mine} size={20} /> : <ActLike className="size-5" strokeWidth={1.8} />}
      {count > 0 && <span className="tabular-nums">{formatNumber(count, locale)}</span>}
      {word && count === 0 && <span>{names.reactions[mine ?? "like"]}</span>}
    </ReactionButton>
  );
}
