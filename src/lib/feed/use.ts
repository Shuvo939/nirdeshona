"use client";

import { feedPrefs } from "@/lib/blog/history";

import type { UseKind } from "./priority-rules";

/*
 * What people do with a thing, for its priority (lib/feed/priority.ts): counted per thing, never kept per
 * reader, so a line of faith counts here too although nobody's interests learn from it. Sent when the reader
 * leaves the page, or when a good number has gathered; nothing at all while learning is off.
 */
const waiting = new Map<string, { item: string; kind: UseKind; n: number }>();
/** Each act once per visit; only "shown" is counted, for what is passed over again and again. */
const told = new Set<string>();
let bound = false;

function flush() {
  if (!waiting.size) return;
  const uses = [...waiting.values()].slice(0, 80);
  for (const u of uses) waiting.delete(`${u.item}|${u.kind}`);
  void fetch("/api/feed/use", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ uses }), keepalive: true }).catch(() => {});
  if (waiting.size) flush();
}

export function countUse(item: string, kind: UseKind) {
  if (typeof window === "undefined" || feedPrefs.get().learn === false) return;
  const k = `${item}|${kind}`;
  if (told.has(k)) return;
  told.add(k);
  if (!bound) {
    bound = true;
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }
  waiting.set(k, { item, kind, n: 1 });
  if (waiting.size >= 60) flush();
}
