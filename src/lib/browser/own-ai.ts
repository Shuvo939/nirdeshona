"use client";

import { useEffect, useSyncExternalStore } from "react";

import { OWN, type OwnState, type OwnTool } from "@/lib/ai/own-rules";

/*
 * What a tool's page needs to know about one's own AI: read once per page, only when a tool asks. `on` is
 * the person's "with my AI" switch; while it is on, requests carry "x-own-ai".
 */
type Here = { state: OwnState | null; on: boolean; /** Which tool's last answer came from it. */ last: Record<string, boolean> };
let here: Here = { state: null, on: false, last: {} };
let asked = false;
const subs = new Set<() => void>();
const set = (v: Partial<Here>) => {
  here = { ...here, ...v };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const NONE: Here = here;

export async function loadOwn(): Promise<void> {
  asked = true;
  const s = await fetch("/api/account/ai").then((r) => (r.ok ? (r.json() as Promise<OwnState>) : null), () => null);
  if (s) set({ state: s });
}
export const putOwn = (state: OwnState) => set({ state });
export const switchOwn = (on: boolean) => set({ on });
export const sawOwn = (key: string, own: unknown) => {
  if (!!here.last[key] !== !!own) set({ last: { ...here.last, [key]: !!own } });
};
/** For every request of a tool. `cost`: the price the person saw beside the button; a higher one is not taken (lib/ai/run). */
export const ownHeaders = (cost?: number): Record<string, string> => ({ ...(here.on && { "x-own-ai": "1" }), ...(cost !== undefined && { "x-pay": String(cost) }) });
export const ownWanted = () => here.on;

export function useOwnState(): Here {
  return useSyncExternalStore(subscribe, () => here, () => NONE);
}

/**
 * For one tool. `name`: the company that would answer, null when none is connected for it. `goes(short)`:
 * will the next answer come from it, with credits short or not. `may`: one can be connected here.
 */
export function useOwn(tool: OwnTool, signedIn = true) {
  const { state, on } = useOwnState();
  useEffect(() => {
    if (!signedIn) return;
    if (!asked) void loadOwn();
    // Connected in another tab meanwhile.
    const again = () => document.visibilityState === "visible" && here.state?.on && here.state.ready && !here.state.list.some((c) => c.status === "active") && void loadOwn();
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [signedIn]);
  const first = state?.on && state.ready && !state.off.includes(tool) ? state.list.find((c) => c.status === "active") : undefined;
  return {
    may: !!state?.on && state.ready && !state.off.includes(tool),
    name: first ? OWN[first.provider].name : null,
    self: !!first && !!state?.first,
    goes: (short: boolean) => !!first && (on || !!state?.first || (short && !!state?.auto)),
  };
}
