import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { recordKitLesson } from "@/lib/course-kit/store";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ set: z.string().regex(/^[a-z0-9]{2,20}-\d{2}$/), given: z.array(z.string().max(240)).max(20) });

/** Marks a practice set by its rules (no AI). A signed-in learner's result is kept; a guest only sees it. A Pro set gives nothing back, not even for an empty paper. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/sets">>("sets POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  const sets = await c?.sets?.();
  if (!c || !sets) return json({ error: "not_found" }, 404);
  if (await rateLimited("normal", `sets:${ipOf(req)}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const at = sets.list.find((s) => s.slug === p.data.set);
  if (!at) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  const closed = await gate.ask(c, user?.id, { set: at.n });
  if (closed) return closed;
  const marked = sets.mark(at.slug, p.data.given);
  if (!marked) return json({ error: "not_found" }, 404);
  const { key, ...result } = marked;
  // An empty paper is not an attempt.
  const saved = !!user && p.data.given.some((x) => x.trim()) && !!(await recordKitLesson(c, user.id, key, { score: result.right, total: result.total, answers: p.data.given }, true).catch(() => null));
  const res = json({ ...result, saved });
  res.headers.set("cache-control", "private, no-store");
  return res;
});
