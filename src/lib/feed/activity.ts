import "server-only";

import { eq, inArray, sql } from "drizzle-orm";

import { unit } from "@/lib/blog/rank";
import { listCourses } from "@/lib/courses";
import { builtinHome, builtinLessonPath } from "@/lib/courses/builtin";
import { courseForMe, type MyClass } from "@/lib/courses/for-me";
import { levelTree, listOpenExams } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { chapters, courses, feedItemState, questions, subjects } from "@/lib/db/schema";
import { liveIds, plainOnly } from "@/lib/exam/custom";
import { released } from "@/lib/exam/released";
import { listGroups } from "@/lib/forum/groups";
import type { Locale } from "@/lib/i18n/config";
import { memo } from "@/lib/memo";
import { SHARED, shared } from "@/lib/shared-cache";
import { publicUrl } from "@/lib/storage/url";
import { sayingsForFeed } from "@/lib/quotes/for-you";
import { STUCK_FROM, STUCK_KEY } from "@/lib/help/chat-signals";
import { asPractice, askable } from "@/lib/study";
import { takesSubject } from "@/lib/syllabus/choices";

import { pickPool, planCards, slotsOfPage, weakSpots, type Activity, type ActivityWhy, type ExamInfo, type PoolRow, type Result } from "./activity-rules";
import { recordEvents } from "./learn";
import { rankExams, weakest } from "./picks";
import { HALF_LIFE_DAYS, rankGroups } from "./learn-rules";

/*
 * The cards between the posts of the community feed (activity-rules.ts says which and when). One
 * read brings everything about the member; exams, courses and the question pool are the same for
 * everyone and kept in memory, so a page of the feed costs two or three small queries more.
 */

const MIN = 60_000;
/** Questions answered in the feed, in feed_item_state ("q:<id>"). */
const QUESTION = "q:";

export type Study = {
  me: (MyClass & { kind: string | null }) | null;
  hasProfile: boolean;
  results: Result[];
  seen: string[];
  days: { day: string; n: number; got: number; of: number }[];
  attempt: { id: string; title: string; expiresAt: string } | null;
  due: number;
  /** Exams taken in the last year. */
  taken: string[];
  /** The member lets the site learn from what they do (feed settings). */
  learn: boolean;
  /** Where they told Disha they are stuck, more than once ("ict/3", "math"). */
  stuck: string[];
  enrolled: { id: string; slug: string; title: string; builtin: string | null; key: string | null; lesson: string | null; subject: string | null; done: number; total: number; finished: boolean }[];
};

const EMPTY: Study = { me: null, hasProfile: false, results: [], seen: [], days: [], attempt: null, due: 0, taken: [], learn: true, stuck: [], enrolled: [] };

const stuckRows = (userId: string) => sql`
  select substr(key, 3) as key from feed_interests where user_id = ${userId} and key like ${`${STUCK_KEY}%`}
    and score * power(0.5, extract(epoch from (now() - updated_at)) / ${HALF_LIFE_DAYS * 86400}) >= ${STUCK_FROM}
  order by score * power(0.5, extract(epoch from (now() - updated_at)) / ${HALF_LIFE_DAYS * 86400}) desc limit 5`;
/** Where they are stuck, strongest first: chapters of our courses and subjects. */
export const stuckOf = async (userId: string): Promise<string[]> => [...(await db.execute<{ key: string }>(stuckRows(userId)))].map((r) => r.key);

/** What the site already knows of this member's studies, in one read. Results held back by their exam don't count. */
export async function studyOf(userId: string): Promise<Study> {
  const [row] = await db.execute<Record<string, unknown>>(sql`
    with mine as (
      select aa.question_id, aa.score, aa.max_score, a.submitted_at, a.exam_id
      from attempt_answers aa join exam_attempts a on a.id = aa.attempt_id
      where a.user_id = ${userId} and a.submitted_at > now() - interval '90 days' and aa.status = 'graded' and aa.max_score > 0 and ${released(sql`a.exam_id`)}
    ), logged as (
      select question_id, at from review_log where user_id = ${userId} and at > now() - interval '30 days'
    )
    select
      (select json_build_object('level', level_slug, 'group', group_slug, 'subjects', subject_slugs, 'kind', account_type) from profiles where user_id = ${userId}) as me,
      (select json_agg(r) from (
        select s.slug as subject, q.chapter_id as chapter, count(*)::int as n, (sum(m.score) / sum(m.max_score))::float8 as pct
        from mine m join questions q on q.id = m.question_id join subjects s on s.id = q.subject_id group by 1, 2 limit 300) r) as results,
      (select json_agg(x.question_id) from (select question_id from mine union select question_id from logged
        union select substr(item_id, 3)::uuid from feed_item_state where user_id = ${userId} and item_id like 'q:%' limit 1500) x) as seen,
      (select json_agg(d) from (
        select to_char(at + interval '6 hours', 'YYYY-MM-DD') as day, count(*)::int as n, coalesce(sum(got), 0)::float8 as got, coalesce(sum(of), 0)::float8 as "of"
        from (select submitted_at as at, score as got, max_score as of from mine where submitted_at > now() - interval '7 days'
              union all select at, null, null from logged where at > now() - interval '7 days') z group by 1) d) as days,
      (select json_build_object('id', a.id, 'title', e.title, 'expiresAt', a.expires_at) from exam_attempts a join exams e on e.id = a.exam_id
        where a.user_id = ${userId} and a.status = 'in_progress' and a.expires_at > now() order by a.started_at desc limit 1) as attempt,
      (select json_agg(distinct a.exam_id) from exam_attempts a where a.user_id = ${userId} and a.submitted_at > now() - interval '1 year') as taken,
      (select prefs->>'learn' from profiles where user_id = ${userId}) as learn,
      (select json_agg(x.key) from (${stuckRows(userId)}) x) as stuck,
      (select count(*)::int from review_cards where review_cards.user_id = ${userId} and review_cards.due_at <= now() and ${askable}) as due,
      (select json_agg(c) from (
        select c.id, c.slug, c.title, c.builtin, l.builtin_key as key, en.last_lesson_id as lesson, s.slug as subject, en.completed_at is not null as finished,
          (select count(*)::int from lesson_progress p where p.course_id = c.id and p.user_id = ${userId}) as done,
          (select count(*)::int from course_lessons cl where cl.course_id = c.id) as total
        from enrollments en join courses c on c.id = en.course_id left join subjects s on s.id = c.subject_id left join course_lessons l on l.id = en.last_lesson_id
        where en.user_id = ${userId} order by coalesce(en.last_seen_at, en.enrolled_at) desc limit 20) c) as enrolled`);
  if (!row) return EMPTY;
  const me = row.me as { level: string | null; group: string | null; subjects: string[] | null; kind: string | null } | null;
  const learn = row.learn !== "false";
  return {
    taken: (row.taken as string[] | null) ?? [],
    learn,
    me: me?.level ? { level: me.level, group: me.group, subjects: me.subjects ?? [], kind: me.kind } : null,
    hasProfile: !!me?.level,
    // Asked not to be learned from: only their class and subjects decide.
    results: learn ? ((row.results as Result[] | null) ?? []) : [],
    stuck: learn ? ((row.stuck as string[] | null) ?? []) : [],
    seen: (row.seen as string[] | null) ?? [],
    days: (row.days as Study["days"] | null) ?? [],
    attempt: row.attempt as Study["attempt"],
    due: Number(row.due ?? 0),
    enrolled: (row.enrolled as Study["enrolled"] | null) ?? [],
  };
}

/** Subjects of the syllabus by slug, for a card's own words. */
const subjectNames = shared("feed:subjects", [SHARED.syllabus], 86_400, () => db.select({ slug: subjects.slug, bn: subjects.nameBn, en: subjects.nameEn }).from(subjects));

/** A level with its parent and children ("ssc" covers "ssc-2027" and the other way round). */
async function family(level: string): Promise<string[]> {
  const tree = await memo("feed:levels", 5 * MIN, () => levelTree());
  const own = tree.find((l) => l.slug === level);
  if (!own) return [];
  return tree.filter((l) => l.id === own.id || l.id === own.parentId || l.parentId === own.id).map((l) => l.id);
}

/** Every one-answer question that can be asked in the feed, by level: short, plain, not in a live exam. Read once a day. */
const poolOf = shared("feed:pool", [SHARED.syllabus], 86_400, async (locale: string, levelKey: string): Promise<PoolRow[]> => {
  const ids = levelKey ? levelKey.split(",") : [];
  const rows = await db.execute<{ id: string; s: string | null; c: string | null }>(sql`
    select q.id, s.slug as s, q.chapter_id as c from questions q left join subjects s on s.id = q.subject_id
    where q.status = 'active' and q.type = 'mcq_single' and q.parent_id is null and ${plainOnly} and q.language = ${locale}
      and length(q.stem) < 420 and q.id not in ${liveIds} and not coalesce(s.hidden, false)
      ${ids.length ? sql`and q.level_id in (${sql.join(ids.map((x) => sql`${x}::uuid`), sql`, `)})` : sql``}
    order by md5(q.id::text) limit 2500`);
  return [...rows].map((r) => [r.id, r.s, r.c]);
});

/** Still askable right now (a question may have gone into a live exam since the pool was read). */
async function stillOpen(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await db.execute<{ id: string }>(sql`select q.id from questions q where q.id in (${sql.join(ids.map((x) => sql`${x}::uuid`), sql`, `)}) and q.status = 'active' and q.id not in ${liveIds}`);
  return new Set([...rows].map((r) => r.id));
}

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

/**
 * The activity cards for one page of the feed, in order. `user` null: a visitor gets questions,
 * popular exams, groups and courses, the same for everyone.
 */
export async function feedActivities(o: { locale: Locale; page: number; seed: string; userId: string | null; study: Study | null; topics?: Record<string, number>; off?: readonly string[]; /** A page kept for a day: nothing that depends on the hour. */ cached?: boolean }): Promise<Activity[]> {
  const { locale, userId } = o;
  const st = o.study ?? EMPTY;
  const me = st.me;
  const bn = locale === "bn";
  const studies = { level: me?.level ?? null, group: me?.group ?? null, subjects: me?.subjects };
  const levelIds = me ? await family(me.level).catch(() => [] as string[]) : [];
  const interest = Object.fromEntries(Object.entries(o.topics ?? {}).filter(([k]) => k.startsWith("sub:")).map(([k, v]) => [k.slice(4), v]));
  const rank = (id: string) => unit(`${o.seed}:${id}`);

  const [names, pool, allExams, allCourses, groups, sayings] = await Promise.all([
    subjectNames().catch(() => []),
    poolOf(locale, levelIds.slice().sort().join(",")).catch(() => [] as PoolRow[]),
    memo(`feed:exams:${locale}`, 5 * MIN, () => listOpenExams(locale)),
    memo(`feed:courses:${locale}`, 5 * MIN, () => listCourses(locale)),
    listGroups(userId).catch(() => []),
    o.off?.includes("quote") ? [] : sayingsForFeed({ locale, topics: o.topics, seed: o.seed }).catch(() => []),
  ]);
  const nameOf = (slug: string | null) => {
    const r = names.find((x) => x.slug === slug);
    return r ? (bn ? r.bn : r.en) : null;
  };

  const takes = (s: string | null) => takesSubject(s, studies);
  const picked = pickPool(pool, { takes, results: st.results, interest, seen: new Set(st.seen), unit: rank, limit: 10 });

  const now = Date.now();
  const weak = weakSpots(st.results);
  const mineExam = (e: (typeof allExams)[number]) => !me || (levelIds.length ? !!e.exam.levelId && levelIds.includes(e.exam.levelId) && takes(e.subjectSlug) : false);
  const taken = new Set(st.taken);
  const exams = rankExams(allExams.filter((e) => e.exam.mode === "practice" && mineExam(e) && e.questionCount > 0 && !taken.has(e.exam.id)), { results: st.results, stuck: st.stuck, chosen: me?.subjects, interest, locale, unit: rank }).slice(0, 5);
  // Live: running now, or starting within two weeks.
  const lives = o.cached
    ? []
    : allExams
        .filter((e) => e.exam.mode === "live" && mineExam(e) && (!e.exam.endsAt || +new Date(e.exam.endsAt) > now) && (!e.exam.startsAt || +new Date(e.exam.startsAt) < now + 14 * 86_400_000))
        .sort((a, b) => +new Date(a.exam.startsAt ?? 0) - +new Date(b.exam.startsAt ?? 0))
        .slice(0, 2);
  const enrolled = new Set(st.enrolled.map((c) => c.id));
  const open = allCourses.filter((c) => !enrolled.has(c.id) && (!me || courseForMe(c, me))).sort((a, b) => Number(b.featured) - Number(a.featured) || b.students - a.students || rank(b.id) - rank(a.id)).slice(0, 3);
  const joined = groups.filter((g) => g.joined).length;
  const toJoin = joined >= 6 ? [] : rankGroups(groups.filter((g) => !g.joined), { topics: o.topics, level: me?.level, stream: me?.group }).slice(0, 6);
  const current = st.enrolled.find((c) => !c.finished && c.total > 0);
  const answered = st.days.reduce((s, d) => s + d.n, 0);

  const plan = planCards({
    ask: !!userId && !st.hasProfile,
    going: !!(st.attempt || current || st.due > 0),
    questions: picked.length,
    exams: exams.length,
    lives: lives.length,
    groups: toJoin.length,
    courses: open.length,
    quotes: sayings.length,
    week: answered >= 10,
    off: o.off,
  });
  const slots = slotsOfPage(plan, o.page);
  if (!slots.length) return [];

  const askIds = slots.filter((s) => s.kind === "question").map((s) => picked[s.n]).filter(Boolean);
  const [qs, ok, builtins] = await Promise.all([
    asPractice(askIds.map((x) => x.id)).catch(() => []),
    stillOpen(askIds.map((x) => x.id)).catch(() => new Set<string>()),
    slots.some((s) => s.kind === "course") && open.length ? db.select({ id: courses.id, builtin: courses.builtin }).from(courses).where(inArray(courses.id, open.map((c) => c.id))) : [],
  ]);
  const subjectOf = new Map(pool.map(([id, s]) => [id, s]));

  const examInfo = (e: (typeof allExams)[number]): ExamInfo => ({
    slug: e.exam.slug,
    title: e.exam.title,
    locale: e.exam.locale,
    subject: bn ? e.subjectBn : e.subjectEn,
    level: bn ? e.levelBn : e.levelEn,
    minutes: e.exam.durationMinutes,
    questions: e.questionCount,
    attempts: e.attempts,
    startsAt: iso(e.exam.startsAt),
    endsAt: iso(e.exam.endsAt),
  });
  const whyExam = (e: (typeof allExams)[number]): ActivityWhy => {
    const name = bn ? e.subjectBn : e.subjectEn;
    if (e.subjectSlug && weak.subjects.has(e.subjectSlug)) return { code: "weak", name };
    return me ? { code: "class" } : { code: e.attempts >= 10 ? "popular" : "open" };
  };

  const out: Activity[] = [];
  for (const { kind, n } of slots) {
    if (kind === "class") out.push({ kind });
    if (kind === "continue")
      out.push({
        kind,
        attempt: st.attempt ? { ...st.attempt, expiresAt: iso(st.attempt.expiresAt)! } : null,
        course: current ? { title: current.title, pct: Math.round((current.done / current.total) * 100), path: builtinLessonPath(current.builtin, current.key) ?? builtinHome(current.builtin) ?? (current.lesson ? `/courses/${current.slug}/learn/${current.lesson}` : `/courses/${current.slug}`) } : null,
        due: st.due,
      });
    if (kind === "question") {
      const p = picked[n];
      const q = p && ok.has(p.id) ? qs.find((x) => x.id === p.id) : null;
      const s = p ? (subjectOf.get(p.id) ?? null) : null;
      if (q && q.options.length > 1) out.push({ kind, q, subject: nameOf(s), why: p.weak ? { code: "weak", name: nameOf(s) } : me ? { code: "class" } : { code: "open" } });
    }
    if (kind === "exam" && exams[n]) out.push({ kind, exam: examInfo(exams[n]), why: whyExam(exams[n]) });
    if (kind === "live" && lives[n]) out.push({ kind, exam: examInfo(lives[n]), why: me ? { code: "class" } : { code: "open" } });
    if (kind === "groups") out.push({ kind, groups: toJoin.map((g) => ({ id: g.id, slug: g.slug, name: bn ? g.nameBn : g.nameEn, members: g.memberCount, posts: g.postCount, image: g.avatarKey ? publicUrl(g.avatarKey) : null })), why: me ? { code: "class" } : { code: "open" } });
    if (kind === "course" && open[n]) {
      const c = open[n];
      out.push({ kind, course: { path: builtinHome(builtins.find((b) => b.id === c.id)?.builtin) ?? `/courses/${c.slug}`, slug: c.slug, title: c.title, subtitle: c.subtitle, coverKey: c.coverKey, category: c.category ?? null, lessons: c.lessons, access: c.access ?? "free", locale: c.locale ?? locale }, why: me ? { code: "class" } : { code: "open" } });
    }
    if (kind === "quote" && sayings[n]) out.push({ kind, quote: sayings[n] });
    if (kind === "week") {
      const got = st.days.reduce((s, d) => s + d.got, 0);
      const of = st.days.reduce((s, d) => s + d.of, 0);
      out.push({ kind, answered, pct: of > 0 ? Math.round((got / of) * 100) : null, days: lastDays(st.days, now) });
    }
  }
  return out;
}

/** The last seven days in Dhaka, oldest first, empty ones included. */
export function lastDays(days: { day: string; n: number }[], now: number): { day: string; n: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now + 6 * 3_600_000 - (6 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, n: days.find((d) => d.day === day)?.n ?? 0 };
  });
}

/** A question the member answered in the feed: not asked again, and its subject counts as interest. */
export async function rememberQuestion(userId: string, id: string): Promise<void> {
  const [q] = await db.select({ slug: subjects.slug }).from(questions).innerJoin(subjects, eq(subjects.id, questions.subjectId)).where(eq(questions.id, id));
  await Promise.all([
    db
      .insert(feedItemState)
      .values({ userId, itemId: QUESTION + id, seen: 1, openedAt: new Date() })
      .onConflictDoUpdate({ target: [feedItemState.userId, feedItemState.itemId], set: { openedAt: new Date(), updatedAt: new Date() } }),
    q ? recordEvents(userId, [{ type: "visit", topic: `sub:${q.slug.replace(/\d+$/, "")}` }]) : null,
  ]);
}

export type WeakChapter = { id: string; subjectId: string; name: string; subject: string; pct: number; answered: number };

/** The chapters to work on now, by name (home). */
export async function weakChapters(results: Result[], locale: Locale, limit = 3): Promise<WeakChapter[]> {
  const weak = weakest(results, limit);
  if (!weak.length) return [];
  const rows = await db
    .select({ id: chapters.id, bn: chapters.nameBn, en: chapters.nameEn, subjectId: subjects.id, subjectBn: subjects.nameBn, subjectEn: subjects.nameEn })
    .from(chapters)
    .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
    .where(inArray(chapters.id, weak.map((w) => w.chapter!)));
  return weak.flatMap((w) => {
    const r = rows.find((x) => x.id === w.chapter);
    return r ? [{ id: r.id, subjectId: r.subjectId, name: (locale === "bn" ? r.bn : r.en) || r.bn, subject: locale === "bn" ? r.subjectBn : r.subjectEn, pct: Math.round(w.pct * 100), answered: w.n }] : [];
  });
}
