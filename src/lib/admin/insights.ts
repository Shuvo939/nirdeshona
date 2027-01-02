import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

/*
 * Admin Insights: how exams, questions, courses and articles are doing.
 * Read-only aggregate queries. Students' own random quizzes (exams.custom) are left out of the exam
 * list but their answers still count for question difficulty. Windows are short (30 / 90 days)
 * because answer rows older than 90 days move to R2 (lib/exam/archive.ts).
 */

export type ExamInsight = { id: string; title: string; mode: string; started: number; finished: number; abandoned: number; avgPct: number | null; avgMin: number | null };
export type QuestionInsight = { id: string; stem: string; type: string; answers: number; correctPct: number | null; skippedPct: number; avgSec: number | null; topWrong: string | null };
export type CourseInsight = { id: string; title: string; status: string; enrolled: number; completed: number; lessons: number; doneRows: number };
export type ArticleInsight = { id: string; title: string; views: number; publishedAt: string | null };

const rows = <T>(r: unknown) => (Array.isArray(r) ? r : ((r as { rows?: T[] }).rows ?? [])) as T[];

export async function examInsights(days = 30): Promise<ExamInsight[]> {
  const r = await db.execute(sql`
    select e.id, e.title, e.mode::text as mode,
      count(*)::int as started,
      count(*) filter (where t.status in ('submitted', 'grading', 'graded'))::int as finished,
      count(*) filter (where t.status = 'expired' or (t.status = 'in_progress' and t.expires_at < now()))::int as abandoned,
      round(avg(case when t.status = 'graded' and not t.own_ai and t.max_score > 0 then t.total_score / t.max_score * 100 end))::int as "avgPct",
      round(avg(case when t.submitted_at is not null then extract(epoch from (t.submitted_at - t.started_at)) end) / 60)::int as "avgMin"
    from exam_attempts t join exams e on e.id = t.exam_id
    where t.started_at > now() - make_interval(days => ${days}) and not e.custom
    group by e.id
    order by started desc
    limit 20`);
  return rows<ExamInsight>(r);
}

/** Questions students get wrong most often (at least `min` graded answers in the window). */
export async function hardestQuestions(days = 90, min = 5): Promise<QuestionInsight[]> {
  const r = await db.execute(sql`
    with a as (
      select aa.question_id, aa.score, aa.max_score, aa.status, aa.time_spent_ms, aa.response
      from attempt_answers aa join exam_attempts t on t.id = aa.attempt_id
      where t.status = 'graded' and t.submitted_at > now() - make_interval(days => ${days})
    )
    select q.id, q.stem, q.type::text as type,
      count(*)::int as answers,
      round(100 * avg(case when a.status <> 'unanswered' and a.max_score > 0 then greatest(a.score, 0) / a.max_score end))::int as "correctPct",
      round(100 * avg(case when a.status = 'unanswered' then 1 else 0 end))::int as "skippedPct",
      round(avg(nullif(a.time_spent_ms, 0)) / 1000)::int as "avgSec",
      (select o.text from a a2 join question_options o on o.id::text = a2.response -> 'optionIds' ->> 0
        where a2.question_id = q.id and a2.status <> 'unanswered' and coalesce(a2.score, 0) <= 0
        group by o.text order by count(*) desc limit 1) as "topWrong"
    from a join questions q on q.id = a.question_id
    group by q.id
    having count(*) >= ${min}
    order by "correctPct" asc nulls last, answers desc
    limit 15`);
  return rows<QuestionInsight>(r);
}

export async function courseInsights(): Promise<CourseInsight[]> {
  const r = await db.execute(sql`
    select c.id, c.title, c.status::text as status,
      (select count(*) from enrollments en where en.course_id = c.id)::int as enrolled,
      (select count(*) from enrollments en where en.course_id = c.id and en.completed_at is not null)::int as completed,
      (select count(*) from course_lessons l where l.course_id = c.id)::int as lessons,
      (select count(*) from lesson_progress p where p.course_id = c.id)::int as "doneRows"
    from courses c
    where c.status <> 'archived'
    order by enrolled desc, c.title
    limit 20`);
  return rows<CourseInsight>(r);
}

/** Most read published articles, and published ones (older than two weeks) that few people open. */
export async function articleInsights(): Promise<{ top: ArticleInsight[]; quiet: ArticleInsight[] }> {
  const pick = (order: "desc" | "asc", olderThan: boolean) =>
    db.execute(sql`
      select id, title, views, published_at as "publishedAt"
      from articles
      where status = 'published' ${olderThan ? sql`and published_at < now() - interval '14 days'` : sql``}
      order by views ${order === "desc" ? sql`desc` : sql`asc`}, published_at desc
      limit 10`);
  const [top, quiet] = await Promise.all([pick("desc", false), pick("asc", true)]);
  return { top: rows<ArticleInsight>(top), quiet: rows<ArticleInsight>(quiet) };
}
