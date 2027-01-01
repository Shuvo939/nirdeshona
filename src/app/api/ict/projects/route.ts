import { courseApi } from "@/lib/course-kit/api";
import { kitContent } from "@/lib/course-kit/all";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { cleanFiles, createProject, listProjects } from "@/lib/ict/progress";

const Create = z.object({
  title: z.string().trim().min(1).max(80),
  kind: z.enum(["c", "python", "web", "sql", "js"]),
  files: z.array(z.object({ name: z.string(), code: z.string() })),
});

export const GET = courseApi<unknown>("projects GET", async () => {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const res = json({ projects: await listProjects(user.id) });
  res.headers.set("cache-control", "private, no-store");
  return res;
});

export const POST = courseApi<unknown>("projects POST", async (req, _ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `ict-project:${user.id}`)) return tooMany();
  const closed = await gate.ask(await kitContent("ict", true), user.id, { tool: "playground" });
  if (closed) return closed;
  const p = Create.safeParse(await req.json().catch(() => null));
  const files = p.success ? cleanFiles(p.data.files) : null;
  if (!p.success || !files) return json({ error: "invalid" }, 400);
  const r = await createProject(user.id, { title: p.data.title, kind: p.data.kind, files });
  return "error" in r ? json({ error: r.error }, 409) : json({ id: r.id });
});
