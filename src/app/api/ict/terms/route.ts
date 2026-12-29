import { json } from "@/lib/http";
import { ictCourse } from "@/lib/ict/course";
import { ICT } from "@/lib/ict/kit";
import { studySheet } from "@/lib/ict/study-sheet";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Every term, formula and summary of the course for the revision popup: static, read once when it is opened. Pro lessons are left out. */
export async function GET() {
  const course = await ictCourse().catch(() => null);
  return json(studySheet(ICT, course));
}
