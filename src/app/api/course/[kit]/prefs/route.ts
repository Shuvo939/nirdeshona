import { getSessionUser } from "@/lib/auth/session";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { saveKitPrefs } from "@/lib/course-kit/store";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { PrefsBody } from "@/lib/ict/prefs-schema";

/** The learner's settings and bookmarks in this course, saved whole. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/prefs">>("prefs POST", async (req, ctx) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `${c.kit.id}:${user.id}`)) return tooMany();
  const p = PrefsBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  await saveKitPrefs(c, user.id, p.data);
  return json({ ok: true });
});
