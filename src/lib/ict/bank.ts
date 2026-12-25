import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { chapters, levels, questions, subjects } from "@/lib/db/schema";
import { memo } from "@/lib/memo";

/*
 * The question bank's HSC ICT subject and its six chapters ("অধ্যায় N: …"), so each course chapter
 * can open the existing practice-quiz builder (/exams/practice) on the right chapter. Questions
 * stay in the bank and are graded by the exam engine on the server.
 */
export type BankChapter = { id: string; questions: number };
export type IctBank = { subjectId: string; chapters: Record<number, BankChapter> } | null;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (s: string) => Number(s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d))));

export function ictBank(): Promise<IctBank> {
  return memo("ict:bank", 10 * 60_000, async () => {
    const [subject] = await db
      .select({ id: subjects.id })
      .from(subjects)
      .innerJoin(levels, eq(levels.id, subjects.levelId))
      .where(and(eq(levels.slug, "hsc"), eq(subjects.slug, "ict")))
      .limit(1);
    if (!subject) return null;
    const rows = await db
      .select({ id: chapters.id, name: chapters.nameBn, n: sql<number>`(select count(*)::int from ${questions} q where q.chapter_id = ${chapters.id} and q.status in ('active','ai_checked'))` })
      .from(chapters)
      .where(and(eq(chapters.subjectId, subject.id), eq(chapters.hidden, false)));
    const out: Record<number, BankChapter> = {};
    for (const r of rows) {
      const m = r.name.match(/অধ্যায়\s*([০-৯0-9])/);
      if (m) out[num(m[1])] = { id: r.id, questions: r.n };
    }
    return { subjectId: subject.id, chapters: out };
  }).catch(() => null);
}
