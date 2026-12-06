import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { saveProgressBatch } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Response = z.union([
  z.object({ optionIds: z.array(z.uuid()).max(20) }),
  z.object({ text: z.string().max(20_000) }),
  z.object({ blanks: z.array(z.string().max(500)).max(20) }),
  z.object({ value: z.string().max(100) }),
  z.object({ pairs: z.record(z.string(), z.string()) }),
]);

const Item = z.object({
  questionId: z.uuid(),
  response: Response.nullable().optional(),
  timeSpentMs: z.number().int().min(0).max(24 * 3600_000).optional(),
  flagged: z.boolean().optional(),
});
// One item, or a batch the runner sends when it syncs (time on several questions at once).
const Body = z.union([Item, z.object({ items: z.array(Item).min(1).max(200) })]);

// Autosave answers, time per question and "review later" flags (debounced by the client).
// On Workers this never touches Postgres: the session comes from the signed cookie cache and the
// answers go to the attempt's Durable Object (lib/exam/live.ts).
export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/answer">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const userId = await getSessionUserId();
  if (!userId) return json({ error: "unauthorized" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { attemptId } = await ctx.params;
  const items = "items" in parsed.data ? parsed.data.items : [parsed.data];
  try {
    await saveProgressBatch(attemptId, userId, items);
    return json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    return errorResponse(err);
  }
}
