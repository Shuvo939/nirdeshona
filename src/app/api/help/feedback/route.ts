import { z } from "zod";

import { ipOf, rateLimited } from "@/lib/edge";
import { recordHelpFeedback } from "@/lib/help";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({ id: z.uuid(), helpful: z.boolean(), note: z.string().max(500).optional() });

// "Was this helpful?" on a help article. Nothing about the reader is stored.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  if (await rateLimited("normal", `helpfb:${ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const ok = await recordHelpFeedback(parsed.data.id, parsed.data.helpful, parsed.data.note ?? null);
    return ok ? json({ ok: true }) : json({ error: "not_found" }, 404);
  } catch (err) {
    return errorResponse(err);
  }
}
