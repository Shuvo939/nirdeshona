import "server-only";

import { bindings } from "@/lib/env";

import { nextState, type SiteChange, type SiteState } from "./state";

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

function newPass(): string {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** The owner's pass (made once and kept across changes). */
export async function sitePass(): Promise<string | null> {
  const kv = bindings().SITE;
  if (!kv) return null;
  const { state } = await getSiteState();
  if (state?.pass) return state.pass;
  const pass = newPass();
  await kv.put("state", JSON.stringify({ ...(state ?? { mode: "open" }), pass }));
  return pass;
}

export async function changeSite(change: SiteChange, by: string): Promise<SiteState> {
  const kv = bindings().SITE;
  if (!kv) throw new Error("The SITE binding is missing (local development without wrangler?)");
  const pass = (await sitePass()) ?? newPass();
  const s = nextState(change, pass, by);
  await kv.put("state", JSON.stringify(s));
  return s;
}
