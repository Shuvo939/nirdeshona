import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { ictCourse, ictLessonOpen, ictTier, ictTouchLesson } from "@/lib/ict/course";
import { ACTIVITY_KINDS, bumpActivity, recordLesson, recordPart } from "@/lib/ict/progress";
import { PARTS } from "@/lib/ict/left";

const Body = z.union([
  z.object({ lesson: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/), part: z.enum(PARTS) }),
  z.object({ lesson: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/), done: z.boolean().optional(), score: z.number().int().min(0).max(50).optional(), total: z.number().int().min(1).max(50).optional(), answers: z.array(z.unknown()).max(50).optional() }),
  z.object({ activity: z.enum(["lab", "run"]) }),
  z.object({ seen: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/) }),
]);

/** Lesson progress and knowledge-check results; lab use and code runs (counts only, no code). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `ict:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  if ("seen" in p.data) {
    // Where the learner is in the course ("continue" on the course page starts here).
    await ictTouchLesson(user.id, p.data.seen).catch(() => {});
    return json({ ok: true });
  }
  if ("activity" in p.data) {
    if (!(ACTIVITY_KINDS as readonly string[]).includes(p.data.activity)) return json({ error: "invalid" }, 400);
    await bumpActivity(user.id, p.data.activity);
    return json({ ok: true });
  }
  const course = await ictCourse().catch(() => null);
  if (!ictLessonOpen(course, p.data.lesson, await ictTier(user.id, course))) return json({ error: "pro" }, 402);
  if ("part" in p.data) return (await recordPart(user.id, p.data.lesson, p.data.part)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  const r = await recordLesson(user.id, p.data.lesson, p.data);
  return r ? json({ ok: true, course: r.course }) : json({ error: "not_found" }, 404);
}
