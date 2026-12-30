import { courseApi } from "@/lib/course-kit/api";
import { kitContent } from "@/lib/course-kit/all";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { passChallenge } from "@/lib/ict/progress";

const Body = z.object({ key: z.string().regex(/^[a-z0-9-]{3,60}$/), code: z.string().min(1).max(64 * 1024) });

/**
 * A challenge passed in the browser. The tests ran on the student's device, so this is a
 * practice record (shown on their dashboard), never an exam mark.
 */
export const POST = courseApi<unknown>("challenge POST", async (req, _ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `ict-challenge:${user.id}`)) return tooMany();
  const closed = await gate.ask(await kitContent("ict", true), user.id, { tool: "challenges" });
  if (closed) return closed;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  return (await passChallenge(user.id, p.data.key, p.data.code)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
});
