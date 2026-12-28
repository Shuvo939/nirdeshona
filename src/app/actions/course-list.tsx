"use server";

import { z } from "zod";

import { CourseCard } from "@/components/course/course-card";
import { listCourses } from "@/lib/courses";

const input = z.object({ locale: z.enum(["bn", "en"]), ids: z.array(z.uuid()).min(1).max(12) });

/** The next cards of /courses, in the order asked. Public: only published courses come back. */
export async function moreCourseCards(raw: z.input<typeof input>): Promise<{ id: string; card: React.ReactNode }[]> {
  const p = input.safeParse(raw);
  if (!p.success) return [];
  const { locale, ids } = p.data;
  const byId = new Map((await listCourses(locale, { ids }, ids.length)).map((c) => [c.id, c]));
  return ids.flatMap((id) => {
    const c = byId.get(id);
    return c ? [{ id, card: <CourseCard c={c} locale={locale} heading="h3" /> }] : [];
  });
}
