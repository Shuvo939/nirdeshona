import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { MAX_SETS, unpackOwn } from "@/lib/course-kit/own-exam";
import { listPapers, startCheck, startModel, startOwn, startSame, startWrong } from "@/lib/course-kit/papers";
import { checkRounds, modelSets } from "@/lib/course-kit/sets";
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

const show = z.enum(["end", "each"]);
const title = z.string().trim().max(60).optional();
const Body = z.union([
  /** A unit's check. */
  z.object({ check: z.number().int().min(0).max(60), timed: z.boolean(), pace: z.number().min(1).max(3).optional(), show: show.optional(), many: z.number().int().min(1).max(5).optional(), round: z.number().int().min(0).max(40).optional() }),
  /** A model test. */
  z.object({ model: z.string().regex(/^[a-z]{2,20}$/), n: z.number().int().min(1).max(60) }),
  /** What was got wrong in a paper of theirs. */
  z.object({ wrong: z.uuid() }),
  /** Their own choice (lib/course-kit/own-exam.ts packOwn). */
  z.object({ own: z.string().max(600), title }),
  /** The same questions as a friend's. */
  z.object({ same: z.array(z.string().regex(/^[a-z0-9]{2,20}-\d{2,3}$/)).min(1).max(MAX_SETS), minutes: z.number().int().min(1).max(600).nullable(), show, title }),
]);

/** Starts a paper in the exam hall. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/papers">>("papers POST", async (req, ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c?.sets) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("strict", `papers:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const b = p.data;
  if ("check" in b) {
    if (!checkRounds(c, b.check)) return json({ error: "not_found" }, 404);
    const closed = await gate.ask(c, user.id, { check: b.check });
    if (closed) return closed;
    const id = await startCheck(c, user.id, b.check, b);
    return id ? own(json({ id })) : json({ error: "not_found" }, 404);
  }
  if ("model" in b) {
    if (!modelSets(c, b.model, b.n)) return json({ error: "not_found" }, 404);
    // The first few models are open like the first few sets of an item.
    const closed = await gate.ask(c, user.id, { set: b.n });
    return closed ?? own(json({ id: await startModel(c, user.id, b.model, b.n) }));
  }
  if ("wrong" in b) {
    // They sat that paper already: whoever is still in the course may go over it.
    const closed = await gate.ask(c, user.id, { set: 1 });
    if (closed) return closed;
    const id = await startWrong(c, user.id, b.wrong);
    return id ? own(json({ id })) : json({ error: "none" }, 404);
  }
  // All sets, or the first few of each item when the rest is Pro: an own exam opens nothing that is shut.
  let most = Infinity;
  if (await gate.ask(c, user.id, { set: 999 })) {
    const facts = await gate.facts(c);
    if (!facts) return json({ error: "unavailable" }, 503);
    most = facts.freeSets;
    const closed = await gate.ask(c, user.id, { set: Math.max(1, most) });
    if (closed) return closed;
  }
  if ("same" in b) {
    const id = await startSame(c, user.id, b.same, most, { minutes: b.minutes, show: b.show, title: b.title });
    return id ? own(json({ id })) : json({ error: most === Infinity ? "not_found" : "pro" }, most === Infinity ? 404 : 402);
  }
  const mine = unpackOwn(b.own);
  if (!mine) return json({ error: "invalid" }, 400);
  const id = await startOwn(c, user.id, mine, most, b.title);
  return id ? own(json({ id })) : json({ error: "none" }, 404);
});
