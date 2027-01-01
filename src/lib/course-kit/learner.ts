import "server-only";

import { sql, type SQL } from "drizzle-orm";

import { proFacts, proOf, type ProFacts } from "@/lib/courses/access";
import { db } from "@/lib/db";
import { PrefsBody } from "@/lib/ict/prefs-schema";

import type { KitCourse } from "./access";
import type { KitContent } from "./content";
import { dhakaDay, summarise, type SummaryDay, type SummaryRow } from "./summary";

/*
 * Everything a course's pages show one learner, read in ONE query (docs/SCALE_BUILD.md, PR 6): /me sends it, and so does every
 * answer to something saved, so the page never has to ask again. What the course itself is comes from its files.
 */
type Raw = {
  rows: (Omit<SummaryRow, "done"> & { done: string | null })[] | null;
  passes: string[] | null;
  days: SummaryDay[] | null;
  projects: number;
  prefs: unknown;
  place: { completed: boolean } | null;
  serial: string | null;
  pro: ProFacts;
};

/** HSC ICT keeps its rows in ict_*, the other courses in kit_* (by course). */
function from(k: KitContent, userId: string): Record<"progress" | "passes" | "activity" | "prefs" | "projects", SQL> {
  if (k.kit.id === "ict") {
    const mine = (table: string) => sql`${sql.raw(table)} x where x.user_id = ${userId}`;
    // Its practice sets, which came later, are kept with the other courses'.
    const both = (own: string, kit: string, cols: string) => sql`${sql.raw(`(select user_id, ${cols} from ${own} union all select user_id, ${cols} from ${kit} where course = 'ict') x`)} where x.user_id = ${userId}`;
    return { progress: both("ict_progress", "kit_progress", "lesson, done, best_score, last_score, total, tries, answers, history, parts"), passes: mine("ict_challenge_passes"), activity: both("ict_activity", "kit_activity", "day, kind, count"), prefs: mine("ict_prefs"), projects: sql`(select count(*)::int from ${mine("ict_projects")})` };
  }
  const mine = (table: string) => sql`${sql.raw(table)} x where x.user_id = ${userId} and x.course = ${k.kit.id}`;
  return { progress: mine("kit_progress"), passes: mine("kit_passes"), activity: mine("kit_activity"), prefs: mine("kit_prefs"), projects: sql`0` };
}

async function read(k: KitContent, userId: string, courseId: string | null): Promise<Raw> {
  const t = from(k, userId);
  const since = dhakaDay(new Date(Date.now() - 60 * 86400_000));
  const [row] = await db.execute<{ all: Raw | string }>(sql`select json_build_object(
    'rows', (select json_agg(json_build_object('lesson', x.lesson, 'done', x.done, 'bestScore', x.best_score, 'lastScore', x.last_score, 'total', x.total, 'tries', x.tries, 'answers', x.answers, 'history', x.history, 'parts', x.parts)) from ${t.progress}),
    'passes', (select json_agg(x.challenge) from ${t.passes}),
    'days', (select json_agg(json_build_object('day', x.day, 'kind', x.kind, 'count', x.count) order by x.day desc) from ${t.activity} and x.day >= ${since}::date),
    'projects', ${t.projects},
    'prefs', (select json_build_object('settings', x.settings, 'marks', x.marks) from ${t.prefs}),
    'place', (select json_build_object('completed', e.completed_at is not null) from enrollments e where e.user_id = ${userId} and e.course_id = ${courseId}::uuid),
    'serial', (select c.serial from certificates c where c.user_id = ${userId} and c.course_id = ${courseId}::uuid limit 1),
    'pro', ${proFacts(userId, courseId)}
  ) as "all"`);
  return typeof row.all === "string" ? (JSON.parse(row.all) as Raw) : row.all;
}

const reckon = (k: KitContent, r: Raw) => {
  const prefs = r.prefs ? PrefsBody.safeParse(r.prefs) : null;
  return summarise(k, { rows: (r.rows ?? []).map((x) => ({ ...x, done: x.done ? new Date(x.done) : null })), passes: r.passes ?? [], days: r.days ?? [], projects: r.projects, prefs: prefs?.success ? prefs.data : null });
};

/** What the learner did, reckoned. */
export const learnerSummary = async (k: KitContent, userId: string) => reckon(k, await read(k, userId, null));

export type LearnerState = ReturnType<typeof summarise> & { user: { id: string; name: string }; tier: "free" | "pro"; enrolled: boolean; completed: boolean; serial: string | null };

/** The same with their place in the course and what they may open. Throws when it can't be read: nobody is told "not bought" by a hiccup. */
export async function learnerState(k: KitContent, course: KitCourse, user: { id: string; name: string }): Promise<LearnerState> {
  const r = await read(k, user.id, course.id);
  return { user: { id: user.id, name: user.name }, tier: proOf(r.pro) ? "pro" : "free", enrolled: !!r.place, completed: !!r.place?.completed, serial: r.serial, ...reckon(k, r) };
}
