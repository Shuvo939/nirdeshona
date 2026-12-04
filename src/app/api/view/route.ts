import { after } from "next/server";
import { z } from "zod";

import { sameOrigin } from "@/lib/http";
import { recordView, VIEW_TYPES } from "@/lib/views";

const Body = z.object({ type: z.enum(VIEW_TYPES), id: z.uuid() });

/** View beacon from the page (see components/content/view-beacon.tsx). Always 204: nothing to tell the browser. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 204 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (parsed.success) after(() => recordView(parsed.data.type, parsed.data.id, req).catch(() => {}));
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
