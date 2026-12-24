import { after } from "next/server";
import { z } from "zod";

import { sameOrigin } from "@/lib/http";
import { getAuth } from "@/lib/auth/server";
import { ownItems, recordView, VIEW_TYPES } from "@/lib/views";

// Ids are uuids, except tutor profiles (a user id: letters, digits, - and _).
const Item = z.object({ type: z.enum(VIEW_TYPES), id: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/) }).refine((i) => i.type === "tutor" || z.uuid().safeParse(i.id).success);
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
    after(async () => {
      // The author's own reading never counts (checked here, whatever the page or card did).
      const me = (await getAuth().api.getSession({ headers: req.headers }).catch(() => null))?.user?.id ?? null;
      const own = me ? await ownItems(me, items).catch(() => null) : new Set<string>();
      if (!own) return; // unsure who wrote them: count nothing rather than the author's views
      await Promise.all(items.filter((i) => !own.has(`${i.type}:${i.id}`)).map((i) => recordView(i.type, i.id, req).catch(() => {})));
    });
  }
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
