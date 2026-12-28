"use server";

import { z } from "zod";

import { ExamCard } from "@/components/exam/exam-card";
import { listOpenExams } from "@/lib/content/queries";

const input = z.object({ locale: z.enum(["bn", "en"]), ids: z.array(z.uuid()).min(1).max(12) });

/** The next cards of /exams, in the order asked. Public: the query only returns open, listed exams. */
export async function moreExamCards(raw: z.input<typeof input>): Promise<{ id: string; card: React.ReactNode }[]> {
  const p = input.safeParse(raw);
  if (!p.success) return [];
  const { locale, ids } = p.data;
  const byId = new Map((await listOpenExams(locale, { ids })).map((i) => [i.exam.id, i]));
  return ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [{ id, card: <ExamCard item={item} locale={locale} headingLevel="h2" /> }] : [];
  });
}
