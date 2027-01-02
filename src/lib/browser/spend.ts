"use client";

import type { CreditChoice } from "@/lib/credits";
import type { Standing } from "@/lib/credits/rules";

/*
 * When credits may be spent without asking: the server's word, never a remembered one. Every page that
 * shows it hears at once when it changes in another tab, and reads it anew when it is looked at again
 * (it may have changed on another device). What may really be taken is settled by the server at the charge.
 */
export type Spend = CreditChoice;

const NAME = "nd.spend";
const here = new Set<(v: Spend) => void>();
let channel: BroadcastChannel | null = null;

function tell(v: Spend) {
  here.forEach((f) => f(v));
  channel ??= typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(NAME);
  channel?.postMessage(v);
}

export const readSpend = (signal?: AbortSignal): Promise<Spend | null> =>
  fetch("/api/credits?choice", { cache: "no-store", signal }).then((r) => (r.ok ? (r.json() as Promise<Spend>) : null), () => null);

/** Saves, and gives back what stands now; null: it wasn't saved. */
export async function saveSpend(part: Partial<Pick<Spend, "upTo" | "perDay" | "perMonth">>): Promise<Spend | null> {
  const v = await fetch("/api/credits", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(part) })
    .then((r) => (r.ok ? (r.json() as Promise<Spend>) : null))
    .catch(() => null);
  if (v) tell(v);
  return v;
}

/** Changed in this tab or another one. */
export function onSpend(f: (v: Spend) => void): () => void {
  here.add(f);
  const c = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(NAME);
  c?.addEventListener("message", (e) => f(e.data as Spend));
  return () => {
    here.delete(f);
    c?.close();
  };
}

/** The same as the line in the chat after an answer, from the settings. */
export const standsNow = (v: Spend): Standing | null => (v.upTo > 0 ? { by: "upto", upTo: v.upTo } : v.today ? { by: "day" } : v.times > 0 ? { by: "times", left: v.times } : null);
