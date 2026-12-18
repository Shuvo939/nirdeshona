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

/**
 * May this request show links into the admin? Only on the admin's own address (or anywhere when
 * there is none, in development): the main site never links into the admin.
 */
export async function adminLinksHere(host: string | null): Promise<boolean> {
  const adminHost = process.env.ADMIN_HOST || (bindings() as { ADMIN_HOST?: string }).ADMIN_HOST;
  return !adminHost || host === adminHost;
}
