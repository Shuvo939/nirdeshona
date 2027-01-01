import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { sprintPost } from "@/lib/course-kit/sprint-api";

/** Questions for the course's level check. */
export const POST = courseApi<unknown>("sprint POST", (req, _ctx, gate) => sprintPost(req, kitContent("ict", true), gate));
