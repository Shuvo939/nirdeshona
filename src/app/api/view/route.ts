import { after } from "next/server";
import { z } from "zod";

import { sameOrigin } from "@/lib/http";
import { recordView, VIEW_TYPES } from "@/lib/views";

const Item = z.object({ type: z.enum(VIEW_TYPES), id: z.uuid() });
// One item (old pages) or a batch from the feed (lib/view-client.ts). Sent as text/plain so
// navigator.sendBeacon works without a preflight.
const Body = z.union([Item.transform((i) => [i]), z.object({ items: z.array(Item).min(1).max(20) }).transform((b) => b.items)]);

/** View beacon. Always 204: nothing to tell the browser. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 204 });
  let json: unknown = null;
  try {
    json = JSON.parse(await req.text());
  } catch {}
  const parsed = Body.safeParse(json);
  if (parsed.success) {
    const items = [...new Map(parsed.data.map((i) => [`${i.type}:${i.id}`, i])).values()];
    after(() => Promise.all(items.map((i) => recordView(i.type, i.id, req).catch(() => {}))));
  }
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
