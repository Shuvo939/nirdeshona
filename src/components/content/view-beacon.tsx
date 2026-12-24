"use client";

import { useEffect } from "react";

import { track } from "@/lib/attention";
import { queueView } from "@/lib/view-client";

/**
 * Opening a post is a view (Shuvo's rule, Dec 2026): counted once the page is really on screen
 * (visible, the reader there, about a second — so a prefetch or a tab opened in the background is
 * not one). The author's own visits never count (checked by /api/view), and one visitor counts once
 * a day. Same rule on every page: blog posts, member and group posts, questions. In feeds the cards
 * count only after real reading (lib/attention.ts: 5–15 s).
 */
export function ViewBeacon({ type, id }: { type: "article" | "thread" | "tuition" | "tutor" | "help"; id: string }) {
  useEffect(() => track(document.body, { minMs: 1000, onSeen: () => void queueView({ type, id }) }), [type, id]);
  return null;
}
