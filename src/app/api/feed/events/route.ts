import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { recordEvents } from "@/lib/feed/learn";
import { FEED_EVENTS } from "@/lib/feed/learn-rules";
import { isStuckKey } from "@/lib/help/chat-signals";
import { sameOrigin } from "@/lib/http";

const item = z.string().regex(/^([ts]:)?[0-9a-f-]{36}$/i);
const Body = z.object({
  events: z
    .array(
      z.object({
        type: z.enum(FEED_EVENTS),
        item: item.optional(),
        ms: z.number().int().min(0).max(3_600_000).optional(),
        // A topic key as the feed gives it: a slug, "#tag" (tags can be Bangla), "sub:physics" or "lvl:hsc".
        topic: z.string().min(1).max(60).regex(/^(#|sub:|lvl:|say:)?[\p{L}\p{N}_-]+$/u).optional(),
        stuck: z.string().max(20).refine(isStuckKey).optional(),
        q: z.string().trim().min(2).max(100).optional(),
        author: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/).optional(),
      }),
    )
    .min(1)
    .max(60),
});

/** What a signed-in reader did in their feed (lib/feed/signals.ts). Visitors' history stays in their browser. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const raw = await req.text();
  if (raw.length > 20_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const user = await getSessionUser().catch(() => null);
  if (!user) return new NextResponse(null, { status: 204 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const b = Body.safeParse(json);
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  await recordEvents(user.id, b.data.events);
  return new NextResponse(null, { status: 204 });
}
