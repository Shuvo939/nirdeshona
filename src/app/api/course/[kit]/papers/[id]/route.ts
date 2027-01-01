import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { cancelPaper, handInOne, readPaper, savePaper, submitPaper } from "@/lib/course-kit/papers";
import { stateAfter } from "@/lib/course-kit/progress-api";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

/*
 * One paper of the learner's own. Every query names its owner, and nobody gets one without having been let in when it began, so there is
 * no gate here: whoever is in the middle of a paper may finish it.
 */
type Ctx = RouteContext<"/api/course/[kit]/papers/[id]">;
const own = (res: Response) => {
  res.headers.set("cache-control", "private, no-store");
  return res;
};
const uuid = z.uuid();
const slug = z.string().regex(/^[a-z0-9]{2,20}-\d{2,3}$/);
const Given = z.record(slug, z.array(z.string().max(240)).max(20)).refine((g) => Object.keys(g).length <= 40);

async function who(req: Request, ctx: Ctx, write: boolean) {
  if (write && !sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const { id } = await ctx.params;
  const c = await kitOfRoute(ctx.params);
  if (!c?.sets || !uuid.safeParse(id).success) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `paper:${user.id}`)) return tooMany();
  return { c, user, id };
}

export const GET = courseApi<Ctx>("papers/[id] GET", async (req, ctx) => {
  const w = await who(req, ctx, false);
  if (w instanceof Response) return w;
  const paper = await readPaper(w.c, w.user.id, w.id);
  return paper ? own(json({ paper })) : json({ error: "not_found" }, 404);
});

const Save = z.object({ given: Given.optional(), flags: z.array(slug).max(40).optional(), self: z.record(slug, z.number().min(0).max(20)).optional() });
/** What was written so far; after handing in, the learner's own marks for their writing. */
export const PATCH = courseApi<Ctx>("papers/[id] PATCH", async (req, ctx) => {
  const w = await who(req, ctx, true);
  if (w instanceof Response) return w;
  const p = Save.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  return (await savePaper(w.c, w.user.id, w.id, p.data)) ? own(json({ ok: true })) : json({ error: "over" }, 409);
});

/** Calls it off: started by mistake, or not ready yet. What was handed in stays. */
export const DELETE = courseApi<Ctx>("papers/[id] DELETE", async (req, ctx) => {
  const w = await who(req, ctx, true);
  if (w instanceof Response) return w;
  if (await cancelPaper(w.c, w.user.id, w.id)) return own(json({ ok: true }));
  const there = await readPaper(w.c, w.user.id, w.id);
  return json({ error: there ? "over" : "not_found" }, there ? 409 : 404);
});

const Hand = z.object({ given: Given.optional(), one: slug.optional() });
/** Hands the paper in, or one question of it when results come after each. */
export const POST = courseApi<Ctx>("papers/[id] POST", async (req, ctx) => {
  const w = await who(req, ctx, true);
  if (w instanceof Response) return w;
  const p = Hand.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const { one, given } = p.data;
  if (one) {
    const m = await handInOne(w.c, w.user.id, w.id, one, given?.[one] ?? []);
    return m ? own(json(m)) : json({ error: "over" }, 409);
  }
  if (!(await submitPaper(w.c, w.user.id, w.id, given))) return json({ error: "not_found" }, 404);
  return own(json({ paper: await readPaper(w.c, w.user.id, w.id), me: await stateAfter(w.c, w.user) }));
});
