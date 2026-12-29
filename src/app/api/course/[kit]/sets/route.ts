import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { kitOfRoute } from "@/lib/course-kit/api";
import { recordKitLesson } from "@/lib/course-kit/store";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { markOf } from "@/lib/eng2/sets";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ set: z.string().regex(/^[a-z]{2,20}-\d{2}$/), given: z.array(z.string().max(240)).max(20) });

/** Marks a practice set by its rules (no AI). A signed-in learner's result is kept; a guest only sees it. */
export async function POST(req: Request, ctx: RouteContext<"/api/course/[kit]/sets">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c || c.kit.id !== "eng2") return json({ error: "not_found" }, 404);
  if (await rateLimited("normal", `sets:${ipOf(req)}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const marked = markOf(p.data.set, p.data.given);
  if (!marked) return json({ error: "not_found" }, 404);
  const { key, ...result } = marked;
  const user = await getSessionUser();
  // An empty paper is not an attempt.
  const saved = !!user && p.data.given.some((x) => x.trim()) && !!(await recordKitLesson(c, user.id, key, { score: result.right, total: result.total, answers: p.data.given }, true).catch(() => null));
  return json({ ...result, saved });
}
