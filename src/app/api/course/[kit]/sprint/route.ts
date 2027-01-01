import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { sprintPost } from "@/lib/course-kit/sprint-api";

/** Questions for a five-minute challenge or the level check. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/sprint">>("sprint POST", (req, ctx, gate) => sprintPost(req, kitOfRoute(ctx.params), gate));
