"use client";

import { useEffect } from "react";

import { track } from "@/lib/attention";
import { queueView } from "@/lib/view-client";

/**
 * Counts a page view once the reader has really stayed: 4 s with the page visible and the reader
 * active (or a deliberate tap on a button on the page; following a link away is not one). Opening
 * and leaving at once is not a view, and the author's own visits never count (checked by /api/view).
 * Same rule on every page: blog posts, member and group posts, questions.
 */
export function ViewBeacon({ type, id }: { type: "article" | "thread"; id: string }) {
  useEffect(() => track(document.body, { minMs: 4000, onSeen: () => void queueView({ type, id }) }), [type, id]);
  return null;
}
