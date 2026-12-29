import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { askOf, kitTouchLesson } from "@/lib/course-kit/access";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { bumpKit, recordKitLesson, recordKitPart } from "@/lib/course-kit/store";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { PARTS } from "@/lib/ict/left";

const Key = z.string().regex(/^[a-z]{1,3}\d{1,2}\/[a-z0-9-]{2,60}$/);
const Body = z.union([
  z.object({ lesson: Key, part: z.enum(PARTS) }),
  z.object({ lesson: Key, done: z.boolean().optional(), score: z.number().int().min(0).max(50).optional(), total: z.number().int().min(1).max(50).optional(), answers: z.array(z.unknown()).max(50).optional() }),
  z.object({ activity: z.literal("lab") }),
  z.object({ seen: Key }),
]);

/** Lesson progress and the results of checks; lab use (a count only). */
export const POST = courseApi<RouteContext<"/api/course/[kit]/progress">>("progress POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `${c.kit.id}:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  if ("seen" in p.data) {
    gate.none("only a place to come back to");
    // Where the learner is in the course ("continue" on the course page starts here).
    await kitTouchLesson(c, user.id, p.data.seen).catch(() => {});
    return json({ ok: true });
  }
  if ("activity" in p.data) {
    gate.none("a count");
    await bumpKit(c, user.id, p.data.activity);
    return json({ ok: true });
  }
  const closed = await gate.ask(c, user.id, askOf(p.data.lesson));
  if (closed) return closed;
  if ("part" in p.data) return (await recordKitPart(c, user.id, p.data.lesson, p.data.part)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  const r = await recordKitLesson(c, user.id, p.data.lesson, p.data);
  return r ? json({ ok: true, course: r.course }) : json({ error: "not_found" }, 404);
});
