import "server-only";

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { kitAsk, openChecks } from "@/lib/course-kit/access";
import { closedBy, type Gate } from "@/lib/course-kit/api";
import { lessonKeyIn, type KitContent } from "@/lib/course-kit/content";
import { LEVEL, pickSprint, shuffled, SPRINTS, type SprintAsk } from "@/lib/course-kit/sprint";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

/** How many lessons are read for one round: two questions or so of each. */
const LESSONS = 10;
const Body = z.object({ n: z.number().int(), level: z.literal(true).optional(), lessons: z.array(z.string().max(80)).max(300).optional() });

/**
 * Questions for a five-minute challenge, from the lessons that are open to this learner (all, or those asked for). Lesson
 * questions, marked in the browser as in the lesson itself: nothing of a set, a check or a model test is ever here.
 */
export async function sprintPost(req: Request, content: Promise<KitContent | null>, gate: Gate): Promise<Response> {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await content;
  if (!c) return json({ error: "not_found" }, 404);
  if (await rateLimited("normal", `sprint:${ipOf(req)}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || (!p.data.level && !SPRINTS.some((s) => s.n === p.data.n))) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const closed = await gate.ask(c, user.id, { tool: "challenges" });
  if (closed) return closed;
  const wanted = p.data.lessons && new Set(p.data.lessons);
  // The level check asks about what the paper has marks for: not the base, strategy or the units of a book.
  const counts = (n: number) => !p.data.level || !c.marks || !!c.marks[n - c.kit.first];
  const units = c.units.filter((u) => counts(u.n)).filter((u) => u.lessons.some((l) => !wanted || wanted.has(lessonKeyIn(c.kit, u, l))));
  if (!units.length) return json({ error: "few" }, 400);
  const facts = await gate.facts(c);
  // The tier is asked through a unit that has Pro lessons, when there is one; elsewhere it makes no difference.
  const probe = units.find((u) => openChecks(c, facts, u.n, "free").length < openChecks(c, facts, u.n, "pro").length) ?? units[0];
  const { verdict, course, tier } = await kitAsk(c, user.id, { check: probe.n });
  const shut = verdict === "pro" ? null : closedBy(verdict);
  if (shut) return shut;
  if (p.data.level) {
    const share = Math.max(1, Math.round(LEVEL.n / units.length));
    const picked = await Promise.all(
      units.map(async (u) => {
        const lessons = shuffled(openChecks(c, course, u.n, tier).filter((l) => l.checks > 0 && !l.extra), Math.random).slice(0, Math.min(share, 3));
        return pickSprint(await Promise.all(lessons.map(async (l) => ({ key: lessonKeyIn(c.kit, u, l), checks: await c.checks(lessonKeyIn(c.kit, u, l)) }))), share, Math.random);
      }),
    );
    return asked(picked.flat());
  }
  const open = units.flatMap((u) => openChecks(c, course, u.n, tier).filter((l) => l.checks > 0 && !l.extra).map((l) => lessonKeyIn(c.kit, u, l))).filter((k) => !wanted || wanted.has(k));
  const keys = shuffled(open, Math.random).slice(0, LESSONS);
  const asks = pickSprint(await Promise.all(keys.map(async (key) => ({ key, checks: await c.checks(key) }))), p.data.n, Math.random);
  return asked(asks);
}

function asked(asks: SprintAsk[]): Response {
  if (asks.length < 5) return json({ error: "few" }, 400);
  const res = json({ asks });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
