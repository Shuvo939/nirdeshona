import { z } from "zod";

import { personOf } from "@/lib/ai/free-use";
import { getSessionUser } from "@/lib/auth/session";
import { translateComments } from "@/lib/community/translate";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ ids: z.array(z.uuid()).min(1).max(20), to: z.enum(["bn", "en"]) });

/**
 * Translations for comments written in the other language. Free for every reader: each comment
 * is translated once, stored, and served from the database afterwards.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  // Per IP and "bulk" (300/min): many readers share one mobile-carrier IP, but a script can't
  // keep the AI provider busy with fresh comment ids.
  if (await rateLimited("bulk", `translate:${ipOf(req)}`)) return tooMany();
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "invalid" }, 400);
  try {
    const user = await getSessionUser();
    return json(await translateComments(body.data.ids, body.data.to, await personOf(user?.id ?? null, req)));
  } catch (err) {
    console.error("[translate]", err instanceof Error ? err.message : err);
    return json({ translations: {} }, 503);
  }
}
