"use client";

import { useEffect } from "react";

import { feedHistory } from "@/lib/blog/history";

/**
 * Blog post pages: note in the reader's own browser that they opened this post (and, if they
 * stay to read, a bit more interest in its topic and writer). Feeds the "For you" order.
 */
export function RecordRead({ id, cat, author }: { id: string; cat: string | null; author: string | null }) {
  useEffect(() => {
    feedHistory.read({ id, cat, author }, 1);
    const t = window.setTimeout(() => feedHistory.read({ id, cat, author }, 1.5), 45_000);
    return () => window.clearTimeout(t);
  }, [id, cat, author]);
  return null;
}
