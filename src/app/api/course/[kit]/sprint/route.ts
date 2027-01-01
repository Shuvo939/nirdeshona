import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { kitAsk, openChecks } from "@/lib/course-kit/access";
import { closedBy, courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { lessonKeyIn } from "@/lib/course-kit/content";
import { pickSprint, shuffled, SPRINTS } from "@/lib/course-kit/sprint";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

/** How many lessons are read for one round: two questions or so of each. */
const LESSONS = 10;
const Body = z.object({ n: z.number().int(), lessons: z.array(z.string().max(80)).max(300).optional() });

/**
 * Questions for a five-minute challenge, from the lessons that are open to this learner (all, or those asked for). Lesson
 * questions, marked in the browser as in the lesson itself: nothing of a set, a check or a model test is ever here.
 */
export const POST = courseApi<RouteContext<"/api/course/[kit]/sprint">>("sprint POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  if (await rateLimited("normal", `sprint:${ipOf(req)}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || !SPRINTS.some((s) => s.n === p.data.n)) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const closed = await gate.ask(c, user.id, { tool: "challenges" });
  if (closed) return closed;
  const wanted = p.data.lessons && new Set(p.data.lessons);
  const units = c.units.filter((u) => u.lessons.some((l) => !wanted || wanted.has(lessonKeyIn(c.kit, u, l))));
  if (!units.length) return json({ error: "few" }, 400);
  const facts = await gate.facts(c);
  // The tier is asked through a unit that has Pro lessons, when there is one; elsewhere it makes no difference.
  const probe = units.find((u) => openChecks(c, facts, u.n, "free").length < openChecks(c, facts, u.n, "pro").length) ?? units[0];
  const { verdict, course, tier } = await kitAsk(c, user.id, { check: probe.n });
  const shut = verdict === "pro" ? null : closedBy(verdict);
  if (shut) return shut;
  const open = units.flatMap((u) => openChecks(c, course, u.n, tier).filter((l) => l.checks > 0 && !l.extra).map((l) => lessonKeyIn(c.kit, u, l))).filter((k) => !wanted || wanted.has(k));
  const keys = shuffled(open, Math.random).slice(0, LESSONS);
  const asks = pickSprint(await Promise.all(keys.map(async (key) => ({ key, checks: await c.checks(key) }))), p.data.n, Math.random);
  if (asks.length < 5) return json({ error: "few" }, 400);
  const res = json({ asks });
  res.headers.set("cache-control", "private, no-store");
  return res;
});
