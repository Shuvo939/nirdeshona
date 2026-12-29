import { courseApi } from "@/lib/course-kit/api";
import { getSessionUser, sessionCheckFailed } from "@/lib/auth/session";
import { ictCourse, ictEnrolment, ictTier, publicCourse } from "@/lib/ict/course";
import { ictSummary } from "@/lib/ict/progress";
import { json } from "@/lib/http";

/**
 * The course's access settings (for everyone: which lessons and tools are Pro) and, when signed in,
 * the learner's tier, enrolment and HSC ICT progress. The course pages themselves are static.
 */
export const GET = courseApi<unknown>("me GET", async () => {
  const [user, course] = await Promise.all([getSessionUser(), ictCourse().catch(() => null)]);
  // Without the course's facts nothing can be said about what is open: the page keeps what it has.
  if (!course) return json({ error: "unavailable" }, 503);
  const pub = publicCourse(course);
  // A broken check is not "signed out": the page keeps what it has instead of asking a member to log in.
  if (!user && (await sessionCheckFailed())) return json({ error: "unavailable" }, 503);
  if (!user) {
    const res = json({ user: null, course: pub });
    res.headers.set("cache-control", "private, no-store");
    return res;
  }
  const [summary, tier, place] = await Promise.all([ictSummary(user.id), ictTier(user.id, course).catch(() => (course.access === "free" ? "free" : null)), ictEnrolment(user.id, course)]);
  // Bought or not isn't known: not "free".
  if (!tier) return json({ error: "unavailable" }, 503);
  const res = json({ user: { id: user.id, name: user.name }, course: pub, tier, ...place, ...summary });
  res.headers.set("cache-control", "private, no-store");
  return res;
});
