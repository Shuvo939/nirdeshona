import "server-only";

import { and, count, desc, eq, gte, isNotNull, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { ictActivity, ictChallengePasses, ictProgress, ictProjects, kitActivity, kitProgress } from "@/lib/db/schema";
import { isRight, rightAnswerText, type Answer, type Question } from "@/lib/ict/questions";

import { byKeyIn, type KitContent } from "./content";
import type { KitId } from "./kit";
import { findSet } from "./sets";
import { dhakaDay } from "./summary";
import { hardest, type Hard, type KeyStats, type Tried } from "./teach-rules";

/*
 * For the teachers of a built-in course (/admin/courses/learning): how far learners get, where they stop and which questions most get wrong.
 * Counts of everyone together; no learner is named and no text of their own writing is read.
 */
const tableOf = (id: KitId): { t: typeof ictProgress | typeof kitProgress; mine: SQL | undefined } => (id === "ict" ? { t: ictProgress, mine: undefined } : { t: kitProgress, mine: eq(kitProgress.course, id) });

export async function kitLearning(id: KitId) {
  const { t, mine } = tableOf(id);
  const a = id === "ict" ? ictActivity : kitActivity;
  const since = dhakaDay(new Date(Date.now() - 30 * 86400_000));
  const [people, rows, activity] = await Promise.all([
    db.select({ n: sql<number>`count(distinct ${t.userId})::int` }).from(t).where(mine),
    db
      .select({
        key: t.lesson,
        readers: sql<number>`count(*)::int`,
        done: sql<number>`count(*) filter (where ${t.done} is not null)::int`,
        left: sql<number>`count(*) filter (where ${t.done} is null and ${t.updatedAt} < now() - interval '7 days')::int`,
        tried: sql<number>`count(*) filter (where ${t.total} > 0)::int`,
        accuracy: sql<number | null>`round(avg(case when ${t.total} > 0 then ${t.lastScore}::numeric / ${t.total} end) * 100)::int`,
      })
      .from(t)
      .where(mine)
      .groupBy(t.lesson),
    db
      .select({ kind: a.kind, n: sql<number>`sum(${a.count})::int`, people: sql<number>`count(distinct ${a.userId})::int` })
      .from(a)
      .where(and(gte(a.day, since), id === "ict" ? undefined : eq(kitActivity.course, id)))
      .groupBy(a.kind),
  ]);
  return { students: people[0]?.n ?? 0, rows: rows as KeyStats[], activity };
}

/** What only HSC ICT counts: saved projects and challenges passed. */
export async function ictExtras() {
  const [projects, passes] = await Promise.all([
    db.select({ n: count() }).from(ictProjects),
    db.select({ challenge: ictChallengePasses.challenge, n: sql<number>`count(*)::int` }).from(ictChallengePasses).groupBy(ictChallengePasses.challenge),
  ]);
  return { projects: projects[0]?.n ?? 0, passes };
}

/** As many learners' latest answers as are marked again for one page: enough to see what goes wrong, little enough for a Worker. */
const LOOK = 200;
export type Look = { title: string; people: number; questions: (Hard & { q: string; right: string; why: string })[] };

/** One lesson's check or one practice set, question by question. Null = no such one, or a kind that isn't marked place by place (writing). */
export async function kitLook(c: KitContent, key: string): Promise<Look | null> {
  const lesson = byKeyIn(c, key);
  const set = key.startsWith("set") ? findSet(c.sets, key.split("/")[1] ?? "") : null;
  if (!lesson && (!set || set.row.key !== key || set.item.write)) return null;
  const { t, mine } = tableOf(c.kit.id);
  const rows = await db.select({ answers: t.answers }).from(t).where(and(mine, eq(t.lesson, key), isNotNull(t.answers))).orderBy(desc(t.updatedAt)).limit(LOOK);
  const given = rows.flatMap(({ answers }) => (Array.isArray(answers) ? [answers] : []));
  if (lesson) {
    const checks = (await c.checks(key)) as Question[];
    // A lesson whose questions changed since: those answers belong to other questions.
    const same = given.filter((a) => a.length === checks.length);
    const tried = same.map((a) => checks.map((q, i): Tried => ({ said: a[i] ? saidOf(q, a[i] as Answer) : null, right: !!a[i] && safely(() => isRight(q, a[i] as Answer)) })));
    return { title: lesson.lesson.title, people: same.length, questions: hardest(tried).map((h) => ({ ...h, q: checks[h.at]!.q, right: rightAnswerText(checks[h.at]!), why: checks[h.at]!.why })) };
  }
  type Gap = { given?: string; right: boolean; answers?: string[]; rule?: string };
  const { row, item } = set!;
  const [{ open }, rules] = [await c.sets!.paper(row.slug), c.rules?.(item.id)];
  const marked: Gap[][] = [];
  for (const a of given) {
    const r = (await c.sets!.mark(row.slug, a.map(String)).catch(() => null)) as { gaps?: Gap[] } | null;
    if (Array.isArray(r?.gaps)) marked.push(r.gaps);
  }
  if (given.length && !marked.length) return null;
  const size = marked[0]?.length ?? 0;
  const same = marked.filter((m) => m.length === size);
  return {
    title: row.title,
    people: same.length,
    questions: hardest(same.map((m) => m.map((g): Tried => ({ said: g.given?.trim() || null, right: g.right })))).map((h) => {
      const g = same[0]![h.at]!;
      const rule = g.rule ? rules?.[g.rule] : undefined;
      return { ...h, q: open.cues[h.at] || tail(open.pieces[h.at] ?? ""), right: g.answers?.[0] ?? "", why: rule ? `${rule.name}: ${rule.why}` : "" };
    }),
  };
}

const tail = (s: string) => (s.length > 60 ? `… ${s.slice(-60).replace(/^\S*\s/, "")} ___` : `${s} ___`);
const safely = (f: () => boolean) => {
  try {
    return f();
  } catch {
    return false;
  }
};
/** An answer in words. Arrangements are only "another order". */
function saidOf(q: Question, a: Answer): string | null {
  switch (a.kind) {
    case "mcq":
      return "options" in q ? (q.options[a.pick] ?? null) : null;
    case "multi":
      return "options" in q ? a.picks.map((i) => q.options[i]).join(", ") || null : null;
    case "tf":
      return a.value ? "সত্য" : "মিথ্যা";
    case "fill": case "number": case "predict":
      return a.text.trim().slice(0, 120) || null;
    default:
      return "অন্য ক্রম";
  }
}
