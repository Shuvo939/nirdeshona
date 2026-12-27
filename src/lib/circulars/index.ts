import "server-only";

import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lt, lte, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { circularFollows, circulars, examPatterns, exams, levels, users } from "@/lib/db/schema";

import { addDays, DEADLINE_REMIND_DAYS, dhakaToday, EXAM_REMIND_DAYS, type View } from "./rules";

export type Circular = typeof circulars.$inferSelect;
const PUBLISHED = eq(circulars.status, "published");

function viewWhere(view: View, today: string): SQL {
  const started = or(isNull(circulars.applyFrom), lte(circulars.applyFrom, today))!;
  if (view === "open") return and(started, or(isNull(circulars.applyUntil), gte(circulars.applyUntil, today)))!;
  if (view === "upcoming") return sql`${circulars.applyFrom} > ${today}`;
  if (view === "exams") return gte(circulars.examDate, today);
  return lt(circulars.applyUntil, today);
}

function viewOrder(view: View) {
  if (view === "open") return [sql`${circulars.applyUntil} asc nulls last`, desc(circulars.publishedAt)];
  if (view === "upcoming") return [asc(circulars.applyFrom)];
  if (view === "exams") return [asc(circulars.examDate)];
  return [desc(circulars.applyUntil)];
}

const like = (q: string) => `%${q.replace(/[%_\\]/g, "")}%`;

export type ListFilter = { view: View; kind: "job" | "admission" | null; q: string | null; limit: number; offset: number; today?: string };

/** Published circulars in one view (open, upcoming, exams, closed), newest deadlines first where it matters. */
export async function listCirculars(f: ListFilter) {
  const today = f.today ?? dhakaToday();
  const where = and(
    PUBLISHED,
    viewWhere(f.view, today),
    f.kind ? eq(circulars.kind, f.kind) : undefined,
    f.q ? or(ilike(circulars.titleBn, like(f.q)), ilike(circulars.titleEn, like(f.q)), ilike(circulars.organization, like(f.q))) : undefined,
  );
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ c: circulars, followers: sql<number>`(select count(*)::int from ${circularFollows} f where f.circular_id = ${circulars.id})` })
      .from(circulars)
      .where(where)
      .orderBy(...viewOrder(f.view))
      .limit(f.limit)
      .offset(f.offset),
    db.select({ total: count() }).from(circulars).where(where),
  ]);
  return { rows, total };
}

/** How many published circulars each view holds (for the tabs), for one kind or all. */
export async function viewCounts(kind: "job" | "admission" | null, today = dhakaToday()): Promise<Record<View, number>> {
  const k = kind ? sql`and ${circulars.kind} = ${kind}` : sql``;
  const [r] = [...(await db.execute(sql`
    select
      count(*) filter (where (${circulars.applyFrom} is null or ${circulars.applyFrom} <= ${today}) and (${circulars.applyUntil} is null or ${circulars.applyUntil} >= ${today}))::int as open,
      count(*) filter (where ${circulars.applyFrom} > ${today})::int as upcoming,
      count(*) filter (where ${circulars.examDate} >= ${today})::int as exams,
      count(*) filter (where ${circulars.applyUntil} < ${today})::int as closed
    from ${circulars} where ${circulars.status} = 'published' ${k}`))] as { open: number; upcoming: number; exams: number; closed: number }[];
  return { open: Number(r?.open ?? 0), upcoming: Number(r?.upcoming ?? 0), exams: Number(r?.exams ?? 0), closed: Number(r?.closed ?? 0) };
}

/** A circular by slug: published ones for everyone, drafts only when `staff` (preview). */
export async function getCircular(slug: string, staff = false) {
  const [row] = await db
    .select({ c: circulars, levelBn: levels.nameBn, levelEn: levels.nameEn, pattern: examPatterns.name })
    .from(circulars)
    .leftJoin(levels, eq(levels.id, circulars.levelId))
    .leftJoin(examPatterns, eq(examPatterns.id, circulars.patternId))
    .where(and(eq(circulars.slug, slug), staff ? undefined : PUBLISHED));
  return row ?? null;
}

/** Public model tests for a circular: made from its exam pattern first, then others at its level. */
export async function modelTestsFor(c: Pick<Circular, "patternId" | "levelId">, limit = 4) {
  if (!c.patternId && !c.levelId) return [];
  return db
    .select({ id: exams.id, slug: exams.slug, title: exams.title, mode: exams.mode, durationMinutes: exams.durationMinutes, fromPattern: sql<boolean>`${exams.patternId} is not distinct from ${c.patternId}` })
    .from(exams)
    .where(
      and(
        inArray(exams.status, ["open", "scheduled"]),
        eq(exams.custom, false),
        isNull(exams.joinCode),
        or(c.patternId ? eq(exams.patternId, c.patternId) : undefined, c.levelId ? eq(exams.levelId, c.levelId) : undefined),
      ),
    )
    .orderBy(desc(sql`${exams.patternId} is not distinct from ${c.patternId}`), desc(exams.createdAt))
    .limit(limit);
}

export async function isFollowing(userId: string, circularId: string) {
  const [r] = await db.select({ id: circularFollows.circularId }).from(circularFollows).where(and(eq(circularFollows.userId, userId), eq(circularFollows.circularId, circularId)));
  return !!r;
}

/** Save or unsave a published circular. Returns the new state, or null when the circular is not public. */
export async function toggleFollow(userId: string, circularId: string): Promise<boolean | null> {
  const [c] = await db.select({ id: circulars.id }).from(circulars).where(and(eq(circulars.id, circularId), PUBLISHED));
  if (!c) return null;
  const gone = await db
    .delete(circularFollows)
    .where(and(eq(circularFollows.userId, userId), eq(circularFollows.circularId, circularId)))
    .returning({ id: circularFollows.circularId });
  if (gone.length) return false;
  await db.insert(circularFollows).values({ userId, circularId }).onConflictDoNothing();
  return true;
}

/** The reader's saved circulars that still matter (not closed, or an exam still ahead). */
export async function mySaved(userId: string, today = dhakaToday()) {
  return db
    .select({ c: circulars })
    .from(circularFollows)
    .innerJoin(circulars, eq(circulars.id, circularFollows.circularId))
    .where(and(eq(circularFollows.userId, userId), PUBLISHED, or(isNull(circulars.applyUntil), gte(circulars.applyUntil, today), gte(circulars.examDate, today))))
    .orderBy(sql`coalesce(${circulars.applyUntil}, ${circulars.examDate}) asc nulls last`)
    .limit(20);
}

/**
 * Bell reminders for saved circulars (cron, the 09:00 Dhaka run only): once when the deadline is two days
 * away or less, once the day before the exam. Bell only by default (kind "system"), so it costs no e-mail.
 */
export async function runCircularReminders(now = new Date()): Promise<{ deadline: number; exam: number } | "skipped"> {
  const dhakaHour = new Date(now.getTime() + 6 * 3_600_000).getUTCHours();
  if (dhakaHour < 8 || dhakaHour > 10) return "skipped";
  const today = dhakaToday(now);
  const { notify } = await import("@/lib/community/notify");
  const out = { deadline: 0, exam: 0 };
  for (const which of ["deadline", "exam"] as const) {
    const col = which === "deadline" ? circulars.applyUntil : circulars.examDate;
    const done = which === "deadline" ? circularFollows.deadlineRemindedAt : circularFollows.examRemindedAt;
    const due = await db
      .select({ userId: circularFollows.userId, id: circulars.id, slug: circulars.slug, titleBn: circulars.titleBn, titleEn: circulars.titleEn, day: col, locale: users.locale })
      .from(circularFollows)
      .innerJoin(circulars, eq(circulars.id, circularFollows.circularId))
      .innerJoin(users, eq(users.id, circularFollows.userId))
      .where(and(PUBLISHED, isNull(done), gte(col, today), lte(col, addDays(today, which === "deadline" ? DEADLINE_REMIND_DAYS : EXAM_REMIND_DAYS))))
      .limit(2000);
    for (const d of due) {
      await db
        .update(circularFollows)
        .set(which === "deadline" ? { deadlineRemindedAt: now } : { examRemindedAt: now })
        .where(and(eq(circularFollows.userId, d.userId), eq(circularFollows.circularId, d.id)));
      const bn = d.locale !== "en";
      const title = bn ? d.titleBn : (d.titleEn ?? d.titleBn);
      const today0 = d.day === today;
      // Saved only last evening: the first run after that is on the exam day itself.
      const examWhen = today0 ? "Exam today" : "Exam tomorrow";
      await notify(d.userId, {
        kind: "system",
        title: which === "deadline" ? (bn ? (today0 ? `আজই আবেদনের শেষ দিন: ${title}` : `আবেদনের সময় শেষ হচ্ছে: ${title}`) : today0 ? `Last day to apply: ${title}` : `Applications close soon: ${title}`) : bn ? (today0 ? `আজ পরীক্ষা: ${title}` : `আগামীকাল পরীক্ষা: ${title}`) : `${examWhen}: ${title}`,
        body: which === "deadline" ? (bn ? "অফিশিয়াল সার্কুলার দেখে সময়মতো আবেদন করুন।" : "Check the official circular and apply in time.") : today0 ? (bn ? "প্রবেশপত্র ও কেন্দ্রের ঠিকানা দেখে সময় হাতে রেখে বের হন।" : "Check your admit card and the centre, and leave early.") : bn ? "শেষবার একটা মডেল টেস্ট দিয়ে নিন।" : "One last model test?",
        email: { title: which === "deadline" ? `Applications close soon: ${d.titleEn ?? d.titleBn}` : `${examWhen}: ${d.titleEn ?? d.titleBn}`, body: "Check the official circular for the details." },
        href: `/circulars/${d.slug}`,
      });
      out[which]++;
    }
  }
  return out;
}

/* ---------------------------------------------------------------- admin */

export async function listCircularsAdmin(status: string | null) {
  return db
    .select({ c: circulars, followers: sql<number>`(select count(*)::int from ${circularFollows} f where f.circular_id = ${circulars.id})` })
    .from(circulars)
    .where(status ? eq(circulars.status, status) : undefined)
    .orderBy(desc(circulars.updatedAt))
    .limit(200);
}

export async function getCircularAdmin(id: string) {
  const [c] = await db.select().from(circulars).where(eq(circulars.id, id));
  return c ?? null;
}

/** Levels (families and their exams) and visible exam patterns for the editor's pickers. */
export async function circularFormOptions() {
  const [lv, pats] = await Promise.all([
    db.select({ id: levels.id, parentId: levels.parentId, nameEn: levels.nameEn, sort: levels.sort }).from(levels).where(eq(levels.hidden, false)).orderBy(asc(levels.sort)),
    db.select({ id: examPatterns.id, name: examPatterns.name }).from(examPatterns).where(eq(examPatterns.hidden, false)).orderBy(asc(examPatterns.name)),
  ]);
  const top = lv.filter((l) => !l.parentId);
  const ordered = top.flatMap((t) => [{ id: t.id, label: t.nameEn }, ...lv.filter((c) => c.parentId === t.id).map((c) => ({ id: c.id, label: `${t.nameEn} → ${c.nameEn}` }))]);
  return { levels: ordered, patterns: pats };
}

export async function followerCount(circularId: string) {
  const [{ n }] = await db.select({ n: count() }).from(circularFollows).where(eq(circularFollows.circularId, circularId));
  return n;
}
