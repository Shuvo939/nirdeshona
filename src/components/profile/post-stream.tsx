"use client";

import { Loader2 } from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { moreMemberPosts } from "@/app/actions/people";
import { ThreadCard, type ThreadCardLabels } from "@/components/feed/thread-card";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { FeedThread } from "@/lib/feed/mixed";

/** Every post of one member, ten more each time the end comes into view (Facebook's profile timeline). */
export function PostStream({ userId, initial, locale, L, community, end }: { userId: string; initial: FeedThread[]; locale: Locale; L: ThreadCardLabels; community: Dict["community"]; end: ReactNode }) {
  const [items, setItems] = useState(initial);
  const [done, setDone] = useState(initial.length < 10);
  const [busy, setBusy] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || done) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || busy) return;
        const last = items[items.length - 1];
        if (!last) return setDone(true);
        setBusy(true);
        const more = await moreMemberPosts(userId, new Date(last.createdAt).toISOString(), locale).catch(() => []);
        setItems((xs) => [...xs, ...more.filter((m) => !xs.some((x) => x.id === m.id))]);
        if (more.length < 10) setDone(true);
        setBusy(false);
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [items, done, busy, userId, locale]);

  return (
    <div className="flex flex-col gap-2 sm:gap-3 max-sm:[&_article]:rounded-none max-sm:[&_article]:border-x-0">
      {items.map((x) => (
        <ThreadCard key={x.id} t={x} locale={locale} L={L} community={community} noFollow />
      ))}
      {done ? end : (
        <div ref={sentinel} className="grid place-items-center py-6 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden />
        </div>
      )}
    </div>
  );
}
