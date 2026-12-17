import "server-only";

import { bindings } from "@/lib/env";

import { nextState, type BotRule, type SiteAccess, type SiteChange, type SiteState } from "./state";

/** The site switch (see ./state.ts). Reads and writes the KV binding SITE; missing binding = always open. */

export async function getSiteState(): Promise<{ state: SiteState | null; available: boolean }> {
  const kv = bindings().SITE;
  if (!kv) return { state: null, available: false };
  const raw = await kv.get("state");
  try {
    return { state: raw ? (JSON.parse(raw) as SiteState) : null, available: true };
  } catch {
    return { state: null, available: true };
  }
}

function kv() {
  const k = bindings().SITE;
  if (!k) throw new Error("The SITE binding is missing (local development without wrangler?)");
  return k;
}

export async function changeSite(change: SiteChange, by: string): Promise<SiteState> {
  const { state } = await getSiteState();
  const s = nextState(state, change, by);
  await kv().put("state", JSON.stringify(s));
  return s;
}

export async function setSiteAccess(allow: SiteAccess, bots: BotRule, by: string): Promise<SiteState> {
  const { state } = await getSiteState();
  const s: SiteState = { ...(state ?? { mode: "open" }), allow, bots, by, at: new Date().toISOString() };
  await kv().put("state", JSON.stringify(s));
  return s;
}

/** "Admin only on its own address" (cf-worker-entry.mjs reads KV "admin-host"). */
export async function getAdminHostOnly(): Promise<boolean> {
  const k = bindings().SITE;
  if (!k) return false;
  return (await k.get("admin-host")) === "only";
}

export async function setAdminHostOnly(on: boolean): Promise<void> {
  if (on) await kv().put("admin-host", "only");
  else await kv().delete("admin-host");
}
