import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { stateAfter } from "@/lib/course-kit/progress-api";
import { practiceSet } from "@/lib/course-kit/sets";
import { hintOf } from "@/lib/course-kit/hint";
import { slipsOf } from "@/lib/course-kit/slips";
import { recordKitLesson } from "@/lib/course-kit/store";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ set: z.string().regex(/^[a-z0-9]{2,20}-\d{2}$/), given: z.array(z.string().max(600)).max(20), /** The learner's own earlier answers, to see again what went wrong (the plan's notebook): nothing is kept. */ look: z.literal(true).optional(), /** Stuck: the rule of one place still to do, never its answer. Nothing is kept. */ hint: z.literal(true).optional() });

/** Marks a practice set by its rules (no AI). A signed-in learner's result is kept; a guest only sees it. A Pro set gives nothing back, not even for an empty paper. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/sets">>("sets POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  const sets = c?.sets;
  if (!c || !sets) return json({ error: "not_found" }, 404);
  if (await rateLimited("normal", `sets:${ipOf(req)}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const f = practiceSet(sets, p.data.set);
  if (!f) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  const closed = await gate.ask(c, user?.id, { set: f.row.n });
  if (closed) return closed;
  const result = await sets.mark(f.row.slug, p.data.given);
  if (p.data.hint) {
    const told = json(hintOf(result, p.data.given, c.rules?.(f.item.id)));
    told.headers.set("cache-control", "private, no-store");
    return told;
  }
  if (p.data.look) {
    const { open } = await sets.paper(f.row.slug);
    const seen = json({ title: open.title, slips: slipsOf(result, open, c.rules?.(f.item.id)) });
    seen.headers.set("cache-control", "private, no-store");
    return seen;
  }
  // An empty paper is not an attempt.
  const saved = !!user && p.data.given.some((x) => x.trim()) && !!(await recordKitLesson(c, user.id, f.row.key, { score: result.right, total: result.total, answers: p.data.given }, true).catch(() => null));
  const res = json({ ...result, saved, ...(saved ? { me: await stateAfter(c, user!) } : {}) });
  res.headers.set("cache-control", "private, no-store");
  return res;
});
