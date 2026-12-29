import { z } from "zod";

import { ipOf, rateLimited } from "@/lib/edge";
import { noteSeen, SeenItem } from "@/lib/help/seen";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({ items: z.array(SeenItem).min(1).max(30), now: z.boolean().optional() });

/** What Disha answered in this browser, a batch at a time (lib/help/seen.ts). No session is read: that would wake the database. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  if (await rateLimited(p.data.now ? "strict" : "normal", `disha-seen:${ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  try {
    const who = `${ipOf(req)}|${req.headers.get("user-agent") ?? ""}`;
    await noteSeen(p.data.items, who, /session_token=/.test(req.headers.get("cookie") ?? ""), p.data.now);
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
