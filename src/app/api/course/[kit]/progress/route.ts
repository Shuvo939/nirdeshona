import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { saveProgress } from "@/lib/course-kit/progress-api";
import { kitKeeper } from "@/lib/course-kit/store";
import { json } from "@/lib/http";

/** Lesson progress and the results of checks; lab use (a count only). */
export const POST = courseApi<RouteContext<"/api/course/[kit]/progress">>("progress POST", async (req, ctx, gate) => {
  const c = await kitOfRoute(ctx.params);
  return c ? saveProgress(req, c, gate, kitKeeper(c)) : json({ error: "not_found" }, 404);
});
