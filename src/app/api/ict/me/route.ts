import { getSessionUser } from "@/lib/auth/session";
import { ictCourse, ictEnrolment, ictTier, publicCourse } from "@/lib/ict/course";
import { ictSummary } from "@/lib/ict/progress";
import { json } from "@/lib/http";

/**
 * The course's access settings (for everyone: which lessons and tools are Pro) and, when signed in,
 * the learner's tier, enrolment and HSC ICT progress. The course pages themselves are static.
 */
export async function GET() {
  const [user, course] = await Promise.all([getSessionUser().catch(() => null), ictCourse().catch(() => null)]);
  const pub = publicCourse(course);
  if (!user) {
    const res = json({ user: null, course: pub });
    res.headers.set("cache-control", "private, no-store");
    return res;
  }
  const [summary, tier, place] = await Promise.all([ictSummary(user.id), ictTier(user.id, course), ictEnrolment(user.id, course)]);
  const res = json({ user: { id: user.id, name: user.name }, course: pub, tier, ...place, ...summary });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
