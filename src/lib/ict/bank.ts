import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { CUSTOM_TYPES, isBoard, liveIds, plainOnly } from "@/lib/exam/custom";
import { db } from "@/lib/db";
import { chapters, levels, questions, subjects } from "@/lib/db/schema";
import { memo } from "@/lib/memo";

/*
 * The question bank's HSC ICT subject and its six chapters ("অধ্যায় N: …"), so each course chapter
 * can open the existing practice-quiz builder (/exams/practice) on the right chapter. Questions
 * stay in the bank and are graded by the exam engine on the server.
 */
export type BankChapter = { id: string; questions: number; board: number };
export type IctBank = { subjectId: string; chapters: Record<number, BankChapter> } | null;

// What the board-question quiz can really serve (same rules as its picker), so the button never opens an empty quiz.
const CUSTOM_LIST = sql.join(CUSTOM_TYPES.map((t) => sql`${t}`), sql`, `);

// Written out: in a one-table select Drizzle prints ${chapters.id} as a bare "id", which a subquery reads as its own row's.
const chapterId = sql.raw(`"chapters"."id"`);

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
      .select({ id: chapters.id, name: chapters.nameBn, n: sql<number>`(select count(*)::int from ${questions} q where q.chapter_id = ${chapterId} and q.status in ('active','ai_checked'))`, board: sql<number>`(select count(*)::int from ${questions} q where q.chapter_id = ${chapterId} and q.status = 'active' and q.parent_id is null and q.type::text in (${CUSTOM_LIST}) and ${plainOnly} and q.language = 'bn' and q.id not in ${liveIds} and ${isBoard})` })
      .from(chapters)
      .where(and(eq(chapters.subjectId, subject.id), eq(chapters.hidden, false)));
    const out: Record<number, BankChapter> = {};
    for (const r of rows) {
      const m = r.name.match(/অধ্যায়\s*([০-৯0-9])/);
      if (m) out[num(m[1])] = { id: r.id, questions: r.n, board: r.board };
    }
    return { subjectId: subject.id, chapters: out };
  }).catch(() => null);
}
