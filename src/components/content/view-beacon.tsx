"use client";

import { useEffect } from "react";

import { track } from "@/lib/attention";
import { queueView } from "@/lib/view-client";

/**
 * Counts a page view once the reader has really stayed: about 3 s with the page visible and the
 * reader active (or a deliberate click on the page). Opening and leaving at once is not a view.
 */
export function ViewBeacon({ type, id }: { type: "article" | "thread"; id: string }) {
  useEffect(() => track(document.body, { minMs: 3000, onSeen: () => void queueView({ type, id }) }), [type, id]);
  return null;
}
