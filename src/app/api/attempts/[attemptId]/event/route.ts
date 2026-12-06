import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { logAttemptEvent } from "@/lib/exam/service";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ type: z.enum(["tab_hidden", "tab_visible", "paste", "offline", "online"]) });

// Suspicious-activity log for live exams (tab switches, paste). Best effort.
export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/event">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const userId = await getSessionUserId();
  if (!userId) return json({ error: "unauthorized" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { attemptId } = await ctx.params;
  await logAttemptEvent(attemptId, userId, parsed.data.type).catch(() => {});
  return json({ ok: true });
}
