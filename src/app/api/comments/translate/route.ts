import { z } from "zod";

import { translateComments } from "@/lib/community/translate";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ ids: z.array(z.uuid()).min(1).max(20), to: z.enum(["bn", "en"]) });

/**
 * Translations for comments written in the other language. Free for every reader: each comment
 * is translated once, stored, and served from the database afterwards.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "invalid" }, 400);
  try {
    return json({ translations: await translateComments(body.data.ids, body.data.to) });
  } catch (err) {
    console.error("[translate]", err instanceof Error ? err.message : err);
    return json({ translations: {} }, 503);
  }
}
