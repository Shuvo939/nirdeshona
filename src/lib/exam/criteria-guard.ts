import "server-only";

import { and, inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { questions } from "@/lib/db/schema";

/** Same rule as criteriaProblem() (lib/grading/criteria.ts), for a `questions` row with this alias: true when it can't be active. */
const lacks = (alias: SQL) => sql`(${alias}.evaluation in ('ai', 'hybrid') and ${alias}.type not in ('creative', 'comprehension') and not coalesce(
  (select jsonb_array_length(r.criteria) > 0 and abs((select sum((c->>'maxScore')::numeric) from jsonb_array_elements(r.criteria) c) - ${alias}.marks) < 0.001
   from rubrics r where r.question_id = ${alias}.id order by r.version desc limit 1), false))`;

/** Top-level questions with no usable criteria, themselves or in one of their parts. A stimulus itself never counts. */
export const withoutCriteria = sql`(${lacks(sql`"questions"`)} or exists (select 1 from questions p where p.parent_id = "questions".id and ${lacks(sql`p`)}))`;

/** Which of these can't be made active yet. */
export async function lackingCriteria(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, ids), withoutCriteria));
  return new Set(rows.map((r) => r.id));
}
