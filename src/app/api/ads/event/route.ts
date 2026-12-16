import { after } from "next/server";
import { z } from "zod";

import { adSnapshot, countAd } from "@/lib/ads";
import { isAdSlot } from "@/lib/ads/core";
import { isBotAgent } from "@/lib/bots";
import { sameOrigin } from "@/lib/http";

const Body = z.object({ items: z.array(z.object({ c: z.uuid(), s: z.string().max(30) })).min(1).max(10) });

/** Impression beacon (an ad at least half on screen for a second). Always 204. */
export async function POST(req: Request) {
  if (!sameOrigin(req) || isBotAgent(req.headers.get("user-agent"))) return new Response(null, { status: 204 });
  let json: unknown = null;
  try {
    json = JSON.parse(await req.text());
  } catch {}
  const parsed = Body.safeParse(json);
  if (parsed.success) {
    after(async () => {
      // Only campaigns that are live now are counted (a made-up id is dropped here, not in Postgres).
      const live = new Set((await adSnapshot().catch(() => ({ inventory: [] }))).inventory.map((c) => c.id));
      const seen = new Set<string>();
      for (const i of parsed.data.items) {
        const k = `${i.c}|${i.s}`;
        if (seen.has(k) || !live.has(i.c) || !isAdSlot(i.s)) continue;
        seen.add(k);
        await countAd("i", i.c, i.s).catch(() => {});
      }
    });
  }
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
