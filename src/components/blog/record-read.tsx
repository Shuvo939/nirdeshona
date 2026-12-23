"use client";

import { useEffect } from "react";

import { feedSignal } from "@/lib/feed/signals";

/**
 * A post's own page (blog post, member's post, question): tells the feed the reader opened it and,
 * if they stay to read (30 s on a visible page), that they really read it. Feeds "For you".
 */
export function RecordRead({ id, cat, author }: { id: string; cat: string | null; author: string | null }) {
  useEffect(() => {
    const post = { id, cat, author };
    feedSignal({ type: "open", item: id }, post);
    let spent = 0;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") spent += now - last;
      last = now;
      if (spent >= 30_000) {
        window.clearInterval(t);
        feedSignal({ type: "read", item: id }, post);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [id, cat, author]);
  return null;
}
