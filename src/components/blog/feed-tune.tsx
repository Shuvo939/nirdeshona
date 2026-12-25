"use client";

import { Ban, Info, Sparkles, ThumbsDown, UserX } from "@/components/icons";

import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { confirmNow } from "@/components/ui/confirm";
import { feedSignal } from "@/lib/feed/signals";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import type { FeedTune } from "./feed-card";
import { muteWriter } from "./feed-settings";

export type TuneLabels = Dict["blog"]["feed"]["tune"];

const fill = (s: string, v: Record<string, string | null | undefined>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

/** One post, as the tune items need it. */
export type TunePost = { id: string; categorySlug: string | null; author: { id: string; name: string } | null; tune?: FeedTune };

/**
 * The part of a card's ⋯ menu that teaches the feed, like Medium's and Facebook's: show more / less
 * like this, not interested in this topic, don't show this writer, and why the post is here.
 * Everything takes effect at once (the card goes away where it should) and is learned for next time.
 */
export function TuneItems({ p, L, close, onHide, item, mine = false }: { p: TunePost; L: TuneLabels; close: () => void; onHide?: (less: boolean, confirmed?: boolean) => void; item: string; mine?: boolean }) {
  const { user } = useAccount();
  const post = { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null };
  const topic = p.tune?.topic && p.tune.topicName ? { key: p.tune.topic, name: p.tune.topicName } : null;
  const why = () => {
    const w = p.tune?.why ?? { code: "explore" };
    const text = (L.reasons as Record<string, string>)[w.code] ?? L.reasons.explore;
    toast(fill(text, { name: p.author?.name ?? "", topic: w.name ?? topic?.name ?? "" }), 5000);
  };
  // Nothing to learn from one's own posts.
  if (mine || (user && user.id === p.author?.id)) return null;
  return (
    <>
      <button type="button" role="menuitem" data-no-view className={item} onClick={() => (close(), feedSignal({ type: "more", item: p.id }, post), toast(L.moreDone))}>
        <Sparkles className="size-4 shrink-0" /> {L.more}
      </button>
      {onHide && (
        <button type="button" role="menuitem" data-no-view className={item} onClick={() => (close(), onHide(true))}>
          <ThumbsDown className="size-4 shrink-0" /> {L.less}
        </button>
      )}
      {topic && onHide && (
        <button
          type="button"
          role="menuitem"
          data-no-view
          className={item}
          onClick={async () => {
            close();
            // A "never" asks first.
            if (!(await confirmNow({ title: fill(L.notTopic, { topic: topic.name }), text: fill(L.topicDone, { topic: topic.name }), confirmLabel: L.confirmYes, icon: <Ban className="size-5" /> }))) return;
            feedSignal({ type: "not_topic", topic: topic.key });
            onHide(false, true);
            toast(fill(L.topicDone, { topic: topic.name }));
          }}
        >
          <Ban className="size-4 shrink-0" /> <span className="min-w-0 leading-snug">{fill(L.notTopic, { topic: topic.name })}</span>
        </button>
      )}
      {p.author && (
        <button
          type="button"
          role="menuitem"
          data-no-view
          className={item}
          onClick={async () => {
            close();
            const name = p.author!.name;
            if (!(await confirmNow({ title: fill(L.mute, { name }), text: fill(L.muteDone, { name }), confirmLabel: L.confirmYes, icon: <UserX className="size-5" /> }))) return;
            muteWriter(p.author!.id, name);
            toast(fill(L.muteDone, { name }));
          }}
        >
          <UserX className="size-4 shrink-0" /> <span className="min-w-0 leading-snug">{fill(L.mute, { name: p.author.name })}</span>
        </button>
      )}
      {p.tune && (
        <button type="button" role="menuitem" data-no-view className={cn(item)} onClick={() => (close(), why())}>
          <Info className="size-4 shrink-0" /> {L.why}
        </button>
      )}
    </>
  );
}
