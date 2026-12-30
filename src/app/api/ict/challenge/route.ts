import { courseApi } from "@/lib/course-kit/api";
import { kitContent } from "@/lib/course-kit/all";
import { stateAfter } from "@/lib/course-kit/progress-api";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { passChallenge } from "@/lib/ict/progress";

const Body = z.object({ key: z.string().regex(/^[a-z0-9-]{3,60}$/), code: z.string().min(1).max(64 * 1024), /** Of a try sent again (lib/browser/course-outbox.ts); passing twice is passing once. */ id: z.string().max(24).optional() });

/**
 * A challenge passed in the browser. The tests ran on the student's device, so this is a
 * practice record (shown on their dashboard), never an exam mark.
 */
export const POST = courseApi<unknown>("challenge POST", async (req, _ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `ict-challenge:${user.id}`)) return tooMany();
  const ict = await kitContent("ict", true);
  const closed = await gate.ask(ict, user.id, { tool: "challenges" });
  if (closed) return closed;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  return (await passChallenge(user.id, p.data.key, p.data.code)) ? json({ ok: true, me: await stateAfter(ict, user) }) : json({ error: "not_found" }, 404);
});
