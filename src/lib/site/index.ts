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

/** "Admin only on its own address" (cf-worker-entry.mjs reads KV "admin-host"); a minute per isolate. */
let adminOnlyMemo: { at: number; on: boolean } | null = null;
export async function getAdminHostOnly(): Promise<boolean> {
  if (adminOnlyMemo && Date.now() - adminOnlyMemo.at < 60_000) return adminOnlyMemo.on;
  const k = bindings().SITE;
  const on = k ? (await k.get("admin-host").catch(() => null)) === "only" : false;
  adminOnlyMemo = { at: Date.now(), on };
  return on;
}

/** May this request show links into the admin? Not on the main site once the admin has its own address. */
export async function adminLinksHere(host: string | null): Promise<boolean> {
  const adminHost = process.env.ADMIN_HOST || (bindings() as { ADMIN_HOST?: string }).ADMIN_HOST;
  if (!adminHost || host === adminHost) return true;
  return !(await getAdminHostOnly());
}

export async function setAdminHostOnly(on: boolean): Promise<void> {
  if (on) await kv().put("admin-host", "only");
  else await kv().delete("admin-host");
  adminOnlyMemo = null;
}
