import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

import type { ModelMarks } from "./shadow-rules";

/** How often teachers changed each model's marks, in the last `days`. Marks by members' own AI are theirs alone. */
export async function marksByModel(days = 30): Promise<ModelMarks[]> {
  return db.execute(sql`
    with last as (
      select distinct on (g.answer_id) g.answer_id, g.provider, g.model, g.prompt_version, g.score
      from grading_results g where g.payer = 'platform' and not g.remembered and g.created_at >= now() - make_interval(days => ${days})
      order by g.answer_id, g.created_at desc
    ), seen as (
      select l.*, (select r.new_score from grading_reviews r where r.answer_id = l.answer_id order by r.created_at desc limit 1) as teacher from last l
    )
    select provider, model, prompt_version as "promptVersion", count(*)::int as marked, count(teacher)::int as reviewed,
           count(*) filter (where abs(teacher - score) > 0.5)::int as changed,
           (avg(teacher - score) filter (where teacher is not null))::float8 as bias
    from seen group by 1, 2, 3 order by marked desc`);
}
