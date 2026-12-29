import { courseApi } from "@/lib/course-kit/api";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { PrefsBody } from "@/lib/ict/prefs-schema";
import { savePrefs } from "@/lib/ict/progress";

/** The learner's course settings and bookmarks, saved whole. */
export const POST = courseApi<unknown>("prefs POST", async (req) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `ict:${user.id}`)) return tooMany();
  const p = PrefsBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  await savePrefs(user.id, p.data);
  return json({ ok: true });
});
