import { getSessionUser, sessionCheckFailed } from "@/lib/auth/session";
import { kitCourse, kitEnrolment, kitTier, publicCourse } from "@/lib/course-kit/access";
import { courseApi, kitOfRoute } from "@/lib/course-kit/api";
import { kitSummary } from "@/lib/course-kit/store";
import { json } from "@/lib/http";

/** The course's access settings (for everyone) and, when signed in, the learner's tier, enrolment and progress. */
export const GET = courseApi<RouteContext<"/api/course/[kit]/me">>("me GET", async (_req, ctx) => {
  const c = await kitOfRoute(ctx.params);
  if (!c) return json({ error: "not_found" }, 404);
  const [user, course] = await Promise.all([getSessionUser(), kitCourse(c).catch(() => null)]);
  // Without the course's facts nothing can be said about what is open: the page keeps what it has.
  if (!course) return json({ error: "unavailable" }, 503);
  const pub = publicCourse(course);
  // A broken check is not "signed out": the page keeps what it has instead of asking a member to log in.
  if (!user && (await sessionCheckFailed())) return json({ error: "unavailable" }, 503);
  let body: unknown = { user: null, course: pub };
  if (user) {
    const [summary, tier, place] = await Promise.all([kitSummary(c, user.id), kitTier(user.id, course).catch(() => (course.access === "free" ? "free" : null)), kitEnrolment(user.id, course)]);
    // Bought or not isn't known: not "free".
    if (!tier) return json({ error: "unavailable" }, 503);
    body = { user: { id: user.id, name: user.name }, course: pub, tier, ...place, ...summary };
  }
  const res = json(body);
  res.headers.set("cache-control", "private, no-store");
  return res;
});
