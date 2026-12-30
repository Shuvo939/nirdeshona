import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { sendMe } from "@/lib/course-kit/me-api";

export const GET = courseApi<unknown>("me GET", async () => sendMe(await kitContent("ict", true)));
