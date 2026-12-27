import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { released } from "@/lib/exam/released";

import { dhakaNow } from "./planner-rules";

/* What the study page says about each tool for this person, in one round trip. Nothing here is guessed: no row, no line. */

export type HubNumbers = {
  exam: { id: string; title: string } | null;
  quiz: { id: string; title: string } | null;
  writing: { score: number; max: number } | null;
  quizLast: { score: number; max: number } | null;
  saved: number;
  result: number | null;
  /** Today's routine: how many there are and how many are left. */
  today: { all: number; left: number };
  cards: number;
};

export async function hubNumbers(userId: string): Promise<HubNumbers> {
  const { day, weekday } = dhakaNow();
  const [r] = await db.execute<{ d: HubNumbers }>(sql`select json_build_object(
    'exam', (select json_build_object('id', a.id, 'title', e.title) from exam_attempts a join exams e on e.id = a.exam_id
      where a.user_id = ${userId} and a.status = 'in_progress' and a.expires_at > now() order by a.started_at desc limit 1),
    'quiz', (select json_build_object('id', r.id, 'title', r.title) from tool_runs r
      where r.user_id = ${userId} and r.tool = 'quiz' and r.trashed_at is null and r.score is null and r.result ? 'answers' and r.updated_at > now() - interval '14 days' order by r.updated_at desc limit 1),
    'writing', (select json_build_object('score', r.score, 'max', r.max) from tool_runs r
      where r.user_id = ${userId} and r.tool = 'writing' and r.trashed_at is null and r.score is not null order by r.created_at desc limit 1),
    'quizLast', (select json_build_object('score', r.score, 'max', r.max) from tool_runs r
      where r.user_id = ${userId} and r.tool = 'quiz' and r.trashed_at is null and r.score is not null order by r.updated_at desc limit 1),
    'saved', (select count(*) from question_bookmarks b where b.user_id = ${userId} and b.trashed_at is null),
    'result', (select round(a.total_score / a.max_score * 100) from exam_attempts a
      where a.user_id = ${userId} and a.status = 'graded' and a.hidden_at is null and a.max_score > 0 and ${released(sql`a.exam_id`)} order by a.submitted_at desc nulls last limit 1),
    'today', (select json_build_object('all', count(*), 'left', count(*) filter (where not done)) from (
      select c.session_id is not null as done from study_sessions s left join study_checks c on c.session_id = s.id and c.day = ${day}
        where s.user_id = ${userId} and s.weekday = ${weekday} and s.archived_at is null and s.trashed_at is null
      union all select t.done_at is not null from study_tasks t where t.user_id = ${userId} and t.day = ${day} and t.trashed_at is null) x),
    'cards', (select count(*) from own_cards c where c.user_id = ${userId} and c.trashed_at is null and c.due_at <= now())
  ) as d`);
  return r.d;
}
