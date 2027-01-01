import { getSessionUser } from "@/lib/auth/session";
import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { endShare, shareOf, shareProject } from "@/lib/ict/share";

type Ctx = RouteContext<"/api/ict/projects/[id]/share">;
const uuid = /^[0-9a-f-]{36}$/i;

/** A project's read-only link: is there one, make one, end it. Only its owner. */
export const GET = courseApi<Ctx>("projects/[id]/share GET", async (_req, ctx) => {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const share = uuid.test(id) ? await shareOf(user.id, id) : undefined;
  if (share === undefined) return json({ error: "not_found" }, 404);
  const res = json({ share });
  res.headers.set("cache-control", "private, no-store");
  return res;
});

export const POST = courseApi<Ctx>("projects/[id]/share POST", async (req, ctx, gate) => {
  const { id } = await ctx.params;
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `ict-share:${user.id}`)) return tooMany();
  const closed = await gate.ask(await kitContent("ict", true), user.id, { tool: "playground" });
  if (closed) return closed;
  const r = uuid.test(id) ? await shareProject(user.id, id) : { error: "not_found" as const };
  return "error" in r ? json({ error: r.error }, r.error === "blocked" ? 409 : 404) : json({ share: r.id });
});

export const DELETE = courseApi<Ctx>("projects/[id]/share DELETE", async (req, ctx) => {
  const { id } = await ctx.params;
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  return uuid.test(id) && (await endShare(user.id, id)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
});
