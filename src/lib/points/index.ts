import "server-only";

import { and, desc, eq, gt, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { userBadges, userPoints, users } from "@/lib/db/schema";

import { getSettings, pointWeights } from "@/lib/settings";

import { DAILY_GOAL, MAX_BOX } from "@/lib/study/srs";

import { POINT_SOURCES, type PointSource } from "./rules";

/*
 * Points are derived from activity rows (admins set the weights in Settings; defaults in ./rules.ts). One "events" query lists
 * every point-earning event with its owner and time; a member's own page sums it live, and the
 * maintenance cron snapshots everyone's totals into user_points for the leaderboard.
 */

const events = (userId?: string) => {
  const own = (col: string) => (userId ? sql.raw(` and ${col} = `).append(sql`${userId}`) : sql``);
  // An exam counts once, at the first graded attempt that passed (pass mark, or 60% without one);
  // members' own quizzes (custom) never count. A top score is 90% or more, also once per exam.
  const passed = (min: string) => sql`
    select a.user_id, min(a.submitted_at) as at from exam_attempts a join exams e on e.id = a.exam_id
    where a.user_id is not null and a.status = 'graded' and not e.custom and a.max_score > 0 and ${sql.raw(min)} ${own("a.user_id")}
    group by a.user_id, a.exam_id`;
  return sql`
    select user_id, 'exam' as src, at from (${passed("a.total_score >= coalesce(e.pass_marks, a.max_score * 0.6)")}) p
    union all
    select user_id, 'topscore', at from (${passed("a.total_score >= a.max_score * 0.9")}) t
    union all
    select user_id, 'lesson', completed_at from lesson_progress where true ${own("user_id")}
    union all
    select user_id, 'course', issued_at from certificates where true ${own("user_id")}
    union all
    select user_id, 'exercise', min(created_at) from exercise_attempts where passed ${own("user_id")} group by user_id, exercise_id
    union all
    select user_id, 'mastered', updated_at from review_cards where box = ${MAX_BOX} ${own("user_id")}
    union all
    select user_id, 'goal', min(at) from review_log where true ${own("user_id")}
      group by user_id, (at + interval '6 hours')::date having count(*) >= ${DAILY_GOAL}
    union all
    select a.author_id, 'answer', a.created_at from forum_answers a
      where a.status = 'visible' and (a.score > 0 or exists (select 1 from forum_threads t where t.accepted_answer_id = a.id)) ${own("a.author_id")}
    union all
    select a.author_id, 'accepted', t.last_activity_at from forum_threads t join forum_answers a on a.id = t.accepted_answer_id
      where a.status = 'visible' and t.author_id <> a.author_id ${own("a.author_id")}
    union all
    select coalesce(a.author_id, t.author_id), 'vote', v.created_at from forum_votes v
      left join forum_answers a on v.target_type = 'answer' and a.id = v.target_id
      left join forum_threads t on v.target_type = 'thread' and t.id = v.target_id
      where v.value > 0 and v.user_id <> coalesce(a.author_id, t.author_id) and coalesce(a.author_id, t.author_id) is not null ${own("coalesce(a.author_id, t.author_id)")}
    union all
    select a.author_id, 'reaction', r.created_at from article_reactions r join articles a on a.id = r.article_id
      where a.author_id is not null and r.user_id <> a.author_id ${own("a.author_id")}
    union all
    select c.user_id, 'reaction', r.created_at from comment_reactions r join comments c on c.id = r.comment_id
      where c.user_id is not null and r.user_id <> c.user_id ${own("c.user_id")}
    union all
    select reviewer_id, 'helpful', created_at from course_review_votes where voter_id <> reviewer_id ${own("reviewer_id")}
    union all
    select author_id, 'article', published_at from articles where status = 'published' and author_id is not null ${own("author_id")}
    union all
    select created_by, 'question', created_at from questions where status = 'active' and parent_id is null and created_by is not null ${own("created_by")}`;
};

/** The weights as a SQL case; values are clamped integers, so inlining them is safe. */
const weightSql = (w: Record<PointSource, number>) =>
  sql.raw(`case src ${POINT_SOURCES.map((s) => `when '${s}' then ${Math.trunc(Number(w[s])) || 0}`).join(" ")} else 0 end`);

export type PointsSummary = {
  total: number;
  week: number;
  counts: Record<PointSource, number>;
  rank: number | null;
  /** Points per event, as set now. */
  weights: Record<PointSource, number>;
};

/** A member's points right now, by source, with this week's share and their all-time rank. */
export async function pointsOf(userId: string): Promise<PointsSummary> {
  const weights = pointWeights(await getSettings());
  const rows = (await db.execute(sql`
    select src, count(*)::int as n, count(*) filter (where at > now() - interval '7 days')::int as w
    from (${events(userId)}) e group by src`)) as unknown as { src: PointSource; n: number; w: number }[];
  const counts = Object.fromEntries(POINT_SOURCES.map((s) => [s, 0])) as Record<PointSource, number>;
  let total = 0;
  let week = 0;
  for (const r of rows) {
    counts[r.src] = r.n;
    total += r.n * weights[r.src];
    week += r.w * weights[r.src];
  }
  const [better] = total > 0 ? await db.select({ n: sql<number>`count(*)::int` }).from(userPoints).where(gt(userPoints.total, total)) : [];
  return { total, week, counts, rank: total > 0 ? (better?.n ?? 0) + 1 : null, weights };
}

/** Cron: rebuild the leaderboard snapshot (derived data only). */
export async function refreshPointsSnapshot(): Promise<number> {
  const weight = weightSql(pointWeights(await getSettings()));
  const rows = (await db.execute(sql`
    with agg as (
      select user_id, sum(${weight})::int as total, coalesce(sum(${weight}) filter (where at > now() - interval '7 days'), 0)::int as week
      from (${events()}) e where user_id is not null group by user_id
    ), up as (
      insert into user_points (user_id, total, week, updated_at)
      select agg.user_id, agg.total, agg.week, now() from agg join users u on u.id = agg.user_id
      on conflict (user_id) do update set total = excluded.total, week = excluded.week, updated_at = now()
      returning user_id
    ), gone as (
      -- members whose last points went away (a deleted comment) drop to zero
      update user_points set total = 0, week = 0, updated_at = now()
      where (total > 0 or week > 0) and user_id not in (select user_id from agg)
      returning user_id
    )
    select (select count(*) from up)::int as n, (select count(*) from gone)::int as z`)) as unknown as { n: number }[];
  return rows[0]?.n ?? 0;
}

export type LeaderRow = { id: string; name: string; image: string | null; username: string | null; points: number };

/** The leaderboard from the snapshot: all time or this week. Blocked members and the team's own accounts (admins) are left out. */
export async function leaderboard(period: "week" | "all", limit = 50): Promise<LeaderRow[]> {
  const col = period === "week" ? userPoints.week : userPoints.total;
  return db
    .select({ id: users.id, name: users.name, image: users.image, username: users.username, points: col })
    .from(userPoints)
    .innerJoin(users, eq(users.id, userPoints.userId))
    .where(and(gt(col, 0), eq(users.banned, false), inArray(users.role, ["student", "teacher", "editor"])))
    .orderBy(desc(col), users.name)
    .limit(limit);
}

/** Badges an admin awarded to a member, newest first. */
export function awardedBadges(userId: string) {
  return db.select().from(userBadges).where(eq(userBadges.userId, userId)).orderBy(desc(userBadges.createdAt));
}
