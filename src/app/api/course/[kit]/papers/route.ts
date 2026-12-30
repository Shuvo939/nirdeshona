import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { listPapers, startCheck } from "@/lib/course-kit/papers";
import { checkRounds } from "@/lib/course-kit/sets";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const own = (res: Response) => {
  res.headers.set("cache-control", "private, no-store");
  return res;
};

/** The learner's last papers in the course, open ones too. */
export const GET = courseApi<RouteContext<"/api/course/[kit]/papers">>("papers GET", async (req, ctx) => {
  const c = await kitOfRoute(ctx.params);
  if (!c?.sets) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return own(json({ papers: [] }));
  return own(json({ papers: await listPapers(c, user.id, new URL(req.url).searchParams.get("ref")?.slice(0, 80)) }));
});

const Body = z.object({ check: z.number().int().min(0).max(60), timed: z.boolean() });

/** Starts a paper: a unit's check in the exam hall. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/papers">>("papers POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c?.sets) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("strict", `papers:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  if (!checkRounds(c, p.data.check)) return json({ error: "not_found" }, 404);
  const closed = await gate.ask(c, user.id, { check: p.data.check });
  if (closed) return closed;
  return own(json({ id: await startCheck(c, user.id, p.data.check, p.data.timed) }));
});
