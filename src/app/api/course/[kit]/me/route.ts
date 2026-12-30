import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { sendMe } from "@/lib/course-kit/me-api";
import { json } from "@/lib/http";

export const GET = courseApi<RouteContext<"/api/course/[kit]/me">>("me GET", async (_req, ctx) => {
  const c = await kitOfRoute(ctx.params);
  return c ? sendMe(c) : json({ error: "not_found" }, 404);
});
