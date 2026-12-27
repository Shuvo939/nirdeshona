"use client";

import { useEffect } from "react";

import { visitTopics } from "@/lib/feed/signals";

/**
 * On a page about one subject (an exam, a course, a lesson): after a few seconds there, its subject
 * counts as a quiet interest (lib/feed/signals.ts visitTopics). Draws nothing.
 */
export function VisitMark({ topics }: { topics: string[] }) {
  const key = topics.join("|");
  useEffect(() => {
    if (!key) return;
    const t = window.setTimeout(() => document.visibilityState === "visible" && visitTopics(key.split("|")), 6000);
    return () => window.clearTimeout(t);
  }, [key]);
  return null;
}
