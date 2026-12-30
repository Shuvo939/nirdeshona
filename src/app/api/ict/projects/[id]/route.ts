import { courseApi } from "@/lib/course-kit/api";
import { kitContent } from "@/lib/course-kit/all";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { cleanFiles, deleteProject, getProject, updateProject } from "@/lib/ict/progress";

const Patch = z.object({ title: z.string().trim().min(1).max(80).optional(), files: z.array(z.object({ name: z.string(), code: z.string() })).optional() });
const uuid = /^[0-9a-f-]{36}$/i;

/** One saved project — only its owner can read, change or delete it. */
export const GET = courseApi<RouteContext<"/api/ict/projects/[id]">>("projects/[id] GET", async (_req, ctx) => {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const p = uuid.test(id) ? await getProject(user.id, id) : null;
  if (!p) return json({ error: "not_found" }, 404);
  const res = json({ project: p });
  res.headers.set("cache-control", "private, no-store");
  return res;
});

export const PATCH = courseApi<RouteContext<"/api/ict/projects/[id]">>("projects/[id] PATCH", async (req, ctx, gate) => {
  const { id } = await ctx.params;
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `ict-save:${user.id}`)) return tooMany();
  const closed = await gate.ask(await kitContent("ict", true), user.id, { tool: "playground" });
  if (closed) return closed;
  const p = Patch.safeParse(await req.json().catch(() => null));
  const files = p.success && p.data.files ? cleanFiles(p.data.files) : undefined;
  if (!p.success || !uuid.test(id) || files === null) return json({ error: "invalid" }, 400);
  const r = await updateProject(user.id, id, { title: p.data.title, files: files ?? undefined });
  return r ? json({ ok: true, updatedAt: r.updatedAt }) : json({ error: "not_found" }, 404);
});

export const DELETE = courseApi<RouteContext<"/api/ict/projects/[id]">>("projects/[id] DELETE", async (req, ctx) => {
  const { id } = await ctx.params;
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  return uuid.test(id) && (await deleteProject(user.id, id)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
});
