import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { findInKit } from "@/lib/course-kit/find";
import { json } from "@/lib/http";
import { isLocale } from "@/lib/i18n/config";

/** Search inside the course (lessons and labs by title, terms and text). The same for everyone, so it is cached. */
export const GET = courseApi<RouteContext<"/api/course/[kit]/find">>("find GET", async (req, ctx) => {
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  const u = new URL(req.url);
  const lang = u.searchParams.get("lang") ?? "bn";
  const res = json({ hits: await findInKit(c, (u.searchParams.get("q") ?? "").slice(0, 80), isLocale(lang) ? lang : "bn") });
  res.headers.set("cache-control", "public, max-age=3600, s-maxage=86400");
  return res;
});
