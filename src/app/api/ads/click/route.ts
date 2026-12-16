import { after } from "next/server";

import { adSnapshot, countAd, getAdCampaign } from "@/lib/ads";
import { isAdSlot, safeAdUrl } from "@/lib/ads/core";
import { isBotAgent } from "@/lib/bots";

/**
 * GET /api/ads/click?c=<campaign>&s=<slot>: counts the click and sends the visitor to the
 * campaign's own address (read here, so this can't be used to redirect anywhere else).
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("c") ?? "";
  const slot = u.searchParams.get("s") ?? "";
  const home = new URL("/", req.url).toString();
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.redirect(home, 302);
  // Live campaigns are in the cached inventory; an ended one is looked up so old links still work.
  const live = (await adSnapshot().catch(() => null))?.inventory.find((x) => x.id === id);
  const c = live ? { creative: live.creative, status: "active" } : await getAdCampaign(id).catch(() => null);
  const to = c ? safeAdUrl(c.creative.url) : null;
  if (!c || !to) return Response.redirect(home, 302);
  if (c.status === "active" && isAdSlot(slot) && !isBotAgent(req.headers.get("user-agent"))) after(() => countAd("c", id, slot, { d: u.searchParams.get("d") === "d" ? "d" : "m", a: u.searchParams.get("a") === "m" ? "m" : "g" }).catch(() => {}));
  return new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store", "referrer-policy": "origin" } });
}
