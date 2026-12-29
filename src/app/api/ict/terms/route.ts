import { courseApi } from "@/lib/course-kit/api";
import { json } from "@/lib/http";
import { ICT } from "@/lib/ict/kit";
import { studySheet } from "@/lib/ict/study-sheet";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Every term, formula and summary of the course for the revision popup: static, read once when it is opened. Pro lessons are left out. */
export const GET = courseApi<unknown>("terms GET", async (_req, _ctx, gate) => {
  // Unreadable facts: fail, so the last good sheet stays.
  const course = await gate.facts(ICT);
  if (!course) throw new Error("hsc-ict: no course row");
  return json(await studySheet(ICT, course));
});
