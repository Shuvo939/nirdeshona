import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { papersGet, papersPost } from "@/lib/course-kit/papers-api";

/** The learner's last papers in the course, open ones too. */
export const GET = courseApi<RouteContext<"/api/course/[kit]/papers">>("papers GET", async (req, ctx) => papersGet(req, await kitOfRoute(ctx.params)));

/** Starts a paper in the exam hall. */
export const POST = courseApi<RouteContext<"/api/course/[kit]/papers">>("papers POST", (req, ctx, gate) => papersPost(req, kitOfRoute(ctx.params), gate));
