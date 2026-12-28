"use client";

import { useEffect } from "react";

import type { QuoteView } from "./quote-item";
import { quoteSignal } from "./signals";

/** A few seconds on a quote's own page count as having read it. */
export function QuoteRead({ q }: { q: Pick<QuoteView, "id" | "quiet" | "categorySlug" | "authorSlug"> }) {
  useEffect(() => {
    const t = window.setTimeout(() => document.visibilityState === "visible" && quoteSignal("read", q), 6000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);
  return null;
}
