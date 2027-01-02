import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { CUSTOM_TYPES } from "@/lib/exam/custom-input";
import { liveIds, plainOnly } from "@/lib/exam/custom";
import { SHARED, shared } from "@/lib/shared-cache";

import type { BankTopic } from "./quiz-topic";

/** What our question bank can ask at once: each class, subject and chapter with how many questions. The same for everybody, read once an hour. */
export const bankTopics = shared("disha:quiz-bank", [SHARED.syllabus], 3600, async (): Promise<BankTopic[]> => {
  const rows = await db.execute<BankTopic>(sql`
    select l.slug as level, l.name_bn as "levelBn", coalesce(l.name_en, l.name_bn) as "levelEn",
           s.id as "subjectId", s.slug as subject, s.name_bn as "subjectBn", coalesce(s.name_en, s.name_bn) as "subjectEn",
           c.id as "chapterId", c.name_bn as "chapterBn", c.name_en as "chapterEn", q.language as lang, count(*)::int as n
    from questions q
    join levels l on l.id = q.level_id
    join subjects s on s.id = q.subject_id
    left join chapters c on c.id = q.chapter_id
    where q.status = 'active' and q.parent_id is null and q.type::text in (${sql.join(CUSTOM_TYPES.map((t) => sql`${t}`), sql`, `)}) and ${plainOnly}
      and q.id not in ${liveIds} and not l.hidden and not s.hidden and not coalesce(c.hidden, false)
    group by l.slug, l.name_bn, l.name_en, l.sort, s.id, s.slug, s.name_bn, s.name_en, c.id, c.name_bn, c.name_en, c.sort, q.language
    order by l.sort, s.name_bn, c.sort nulls last`);
  return [...rows].map((r) => ({ ...r, n: Number(r.n) }));
});
