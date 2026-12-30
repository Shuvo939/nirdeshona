import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { saveProgress } from "@/lib/course-kit/progress-api";
import { ictKeeper } from "@/lib/ict/progress";

/** Lesson progress and knowledge-check results; lab use and code runs (counts only, no code). */
export const POST = courseApi<unknown>("progress POST", async (req, _ctx, gate) => saveProgress(req, await kitContent("ict", true), gate, ictKeeper));
