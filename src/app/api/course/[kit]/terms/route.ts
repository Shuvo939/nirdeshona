import { kitCourse } from "@/lib/course-kit/access";
import { kitOfRoute } from "@/lib/course-kit/api";
import { json } from "@/lib/http";
import { studySheet } from "@/lib/ict/study-sheet";

/** Every term, rule and summary of the course for the revision popup, the same for everyone. Pro lessons are left out. */
export async function GET(_req: Request, ctx: RouteContext<"/api/course/[kit]/terms">) {
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  const course = await kitCourse(c).catch(() => null);
  if (!course) return json({ error: "unavailable" }, 503);
  const res = json(studySheet(c, course));
  res.headers.set("cache-control", "public, max-age=600, s-maxage=3600");
  return res;
}
