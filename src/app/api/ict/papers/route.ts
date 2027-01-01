import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { papersGet, papersPost } from "@/lib/course-kit/papers-api";

/** The learner's last papers in the course, open ones too. */
export const GET = courseApi<unknown>("papers GET", async (req) => papersGet(req, await kitContent("ict", true)));

/** Starts a paper in the exam hall. */
export const POST = courseApi<unknown>("papers POST", (req, _ctx, gate) => papersPost(req, kitContent("ict", true), gate));
