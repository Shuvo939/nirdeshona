import "server-only";

import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { competitionEntries, examAttempts, exams, institutionMembers, institutions, users } from "@/lib/db/schema";
import { newJoinCode, normalizeCode } from "@/lib/exam/competition-rules";
import { counted } from "@/lib/exam/counted";

import { buildQuizReport } from "./report";
import { institutionSlug, pct1, roleAfterJoin, type InstRole } from "./rules";

/*
 * Institutions: a teacher creates one (and becomes its admin), students and teachers join with
 * separate codes, and the institution's quizzes are competitions linked through exams.institution_id.
 * Members register for those quizzes without the quiz's join code.
 */

const uniqueClash = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return err?.code === "23505" || err?.cause?.code === "23505";
};

/** Retry a write that uses fresh random codes until no unique index clashes. */
async function withFreshCodes<T>(write: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 5; i++) {
    try {
      return await write();
    } catch (e) {
      if (!uniqueClash(e)) throw e;
    }
  }
  throw new Error("could not make unique institution codes");
}

const suffix = () => newJoinCode().slice(0, 4).toLowerCase();

export async function createInstitution(userId: string, name: string): Promise<{ id: string; slug: string }> {
  return withFreshCodes(() =>
    db.transaction(async (tx) => {
      const [row] = await tx
        .insert(institutions)
        .values({ name, slug: institutionSlug(name, suffix()), studentCode: newJoinCode(), teacherCode: newJoinCode(), createdBy: userId })
        .returning({ id: institutions.id, slug: institutions.slug });
      await tx.insert(institutionMembers).values({ institutionId: row.id, userId, role: "admin" });
      return row;
    }),
  );
}

export type JoinResult = { ok: true; slug: string; id: string; role: InstRole; changed: boolean } | { error: "code" };

/** Join with a student or teacher code. A teacher code also promotes an existing student member. */
export async function joinInstitution(userId: string, input: unknown): Promise<JoinResult> {
  const code = normalizeCode(input);
  if (!code) return { error: "code" };
  const [inst] = await db
    .select({ id: institutions.id, slug: institutions.slug, studentCode: institutions.studentCode, teacherCode: institutions.teacherCode })
    .from(institutions)
    .where(sql`${institutions.studentCode} = ${code} or ${institutions.teacherCode} = ${code}`);
  if (!inst) return { error: "code" };
  const kind = inst.teacherCode === code ? "teacher" : "student";
  const current = await memberRole(inst.id, userId);
  const next = roleAfterJoin(current, kind);
  if (!next) return { ok: true, slug: inst.slug, id: inst.id, role: current!, changed: false };
  await db
    .insert(institutionMembers)
    .values({ institutionId: inst.id, userId, role: next })
    .onConflictDoUpdate({ target: [institutionMembers.institutionId, institutionMembers.userId], set: { role: next } });
  return { ok: true, slug: inst.slug, id: inst.id, role: next, changed: true };
}

export async function memberRole(institutionId: string, userId: string): Promise<InstRole | null> {
  const [row] = await db
    .select({ role: institutionMembers.role })
    .from(institutionMembers)
    .where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.userId, userId)));
  return row?.role ?? null;
}

export async function myInstitutions(userId: string) {
  return db
    .select({
      id: institutions.id,
      slug: institutions.slug,
      name: institutions.name,
      role: institutionMembers.role,
      members: sql<number>`(select count(*)::int from ${institutionMembers} m where m.institution_id = ${institutions.id})`,
    })
    .from(institutionMembers)
    .innerJoin(institutions, eq(institutions.id, institutionMembers.institutionId))
    .where(eq(institutionMembers.userId, userId))
    .orderBy(asc(institutions.name));
}

/** The institution and the viewer's role in it; null when it doesn't exist or they aren't a member. */
export async function institutionForMember(slug: string, userId: string) {
  const [row] = await db
    .select({ inst: institutions, role: institutionMembers.role })
    .from(institutions)
    .innerJoin(institutionMembers, and(eq(institutionMembers.institutionId, institutions.id), eq(institutionMembers.userId, userId)))
    .where(eq(institutions.slug, slug));
  return row ?? null;
}

/** A fresh student or teacher code; the old one stops working at once. */
export async function regenerateCode(institutionId: string, kind: "student" | "teacher"): Promise<void> {
  await withFreshCodes(() =>
    db
      .update(institutions)
      .set(kind === "student" ? { studentCode: newJoinCode() } : { teacherCode: newJoinCode() })
      .where(eq(institutions.id, institutionId)),
  );
}

export async function members(institutionId: string) {
  return db
    .select({ userId: users.id, name: users.name, role: institutionMembers.role, joinedAt: institutionMembers.joinedAt })
    .from(institutionMembers)
    .innerJoin(users, eq(users.id, institutionMembers.userId))
    .where(eq(institutionMembers.institutionId, institutionId))
    .orderBy(sql`case ${institutionMembers.role} when 'admin' then 0 when 'teacher' then 1 else 2 end`, asc(users.name));
}

export type RemoveResult = { ok: true } | { error: "last_admin" | "not_member" };

/** Remove a member (or leave). The last admin can't go, so an institution is never orphaned. */
export async function removeMember(institutionId: string, userId: string): Promise<RemoveResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ role: institutionMembers.role })
      .from(institutionMembers)
      .where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.userId, userId)))
      .for("update");
    if (!row) return { error: "not_member" } as const;
    if (row.role === "admin") {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(institutionMembers)
        .where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.role, "admin")));
      if (n <= 1) return { error: "last_admin" } as const;
    }
    await tx.delete(institutionMembers).where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.userId, userId)));
    return { ok: true } as const;
  });
}

/**
 * Before an account goes: an institution where it is the only admin passes to its longest-standing
 * teacher, so the others keep someone who can manage it. With no teacher it stays as it is.
 */
export async function handOverInstitutions(userId: string): Promise<void> {
  await db.execute(sql`
    update institution_members m set role = 'admin'
    from (
      select distinct on (t.institution_id) t.institution_id, t.user_id
      from institution_members t
      join institution_members me on me.institution_id = t.institution_id and me.user_id = ${userId} and me.role = 'admin'
      where t.role = 'teacher'
        and not exists (select 1 from institution_members o where o.institution_id = t.institution_id and o.role = 'admin' and o.user_id <> ${userId})
      order by t.institution_id, t.joined_at asc
    ) next
    where m.institution_id = next.institution_id and m.user_id = next.user_id`);
}

/** The institution's quizzes with entrants and the average of graded attempts (staff view). */
export async function institutionQuizzes(institutionId: string) {
  const rows = await db
    .select({ id: exams.id, slug: exams.slug, title: exams.title, status: exams.status, startsAt: exams.startsAt, endsAt: exams.endsAt, joinCode: exams.joinCode })
    .from(exams)
    .where(eq(exams.institutionId, institutionId))
    .orderBy(desc(sql`coalesce(${exams.startsAt}, ${exams.createdAt})`));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [entries, graded] = await Promise.all([
    db
      .select({ examId: competitionEntries.examId, n: sql<number>`count(*)::int` })
      .from(competitionEntries)
      .where(inArray(competitionEntries.examId, ids))
      .groupBy(competitionEntries.examId),
    db
      .select({
        examId: examAttempts.examId,
        n: sql<number>`count(*)::int`,
        score: sql<number>`sum(${examAttempts.totalScore})::float`,
        maxScore: sql<number>`sum(${examAttempts.maxScore})::float`,
      })
      .from(examAttempts)
      .where(and(inArray(examAttempts.examId, ids), eq(examAttempts.status, "graded"), counted))
      .groupBy(examAttempts.examId),
  ]);
  const entrants = new Map(entries.map((e) => [e.examId, e.n]));
  const grades = new Map(graded.map((g) => [g.examId, g]));
  return rows.map((r) => {
    const g = grades.get(r.id);
    return { ...r, entrants: entrants.get(r.id) ?? 0, graded: g?.n ?? 0, avgPct: g ? pct1(g.score, g.maxScore) : null };
  });
}

/** Quizzes a member can still take (scheduled or open, not over). */
export async function openInstitutionQuizzes(institutionId: string, now = new Date()) {
  return db
    .select({ id: exams.id, slug: exams.slug, title: exams.title, startsAt: exams.startsAt, endsAt: exams.endsAt })
    .from(exams)
    .where(and(eq(exams.institutionId, institutionId), inArray(exams.status, ["scheduled", "open"]), or(isNull(exams.endsAt), gt(exams.endsAt, now))))
    .orderBy(asc(exams.startsAt));
}

/** Each student member's graded results on the institution's quizzes (best attempt per quiz). */
export async function studentResults(institutionId: string) {
  const students = await db
    .select({ userId: users.id, name: users.name })
    .from(institutionMembers)
    .innerJoin(users, eq(users.id, institutionMembers.userId))
    .where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.role, "student")))
    .orderBy(asc(users.name));
  if (!students.length) return [];
  const best = await db.execute<{ user_id: string; quizzes: number; pct: number | null; last_at: string | null }>(sql`
    select user_id, count(*)::int as quizzes, avg(pct)::float as pct, max(at) as last_at from (
      select distinct on (a.user_id, a.exam_id) a.user_id, a.exam_id,
             case when a.max_score > 0 then a.total_score / a.max_score * 100 end as pct, a.graded_at as at
      from ${examAttempts} a join ${exams} x on x.id = a.exam_id
      where x.institution_id = ${institutionId} and a.status = 'graded' and not a.own_ai
        and a.user_id in (${sql.join(students.map((s) => sql`${s.userId}`), sql`, `)})
      order by a.user_id, a.exam_id, a.total_score desc
    ) b group by user_id`);
  const byUser = new Map(best.map((r) => [r.user_id, r]));
  return students.map((s) => {
    const r = byUser.get(s.userId);
    return { ...s, quizzes: r?.quizzes ?? 0, avgPct: r?.pct == null ? null : Math.round(r.pct * 10) / 10, lastAt: r?.last_at ? new Date(r.last_at) : null };
  });
}

/* ------------------------------------------------------------------ links to exams */

/** Institutions an exam can be linked to by this staff user (where they are admin or teacher). */
export async function staffInstitutions(userId: string) {
  return db
    .select({ id: institutions.id, name: institutions.name })
    .from(institutionMembers)
    .innerJoin(institutions, eq(institutions.id, institutionMembers.institutionId))
    .where(and(eq(institutionMembers.userId, userId), inArray(institutionMembers.role, ["admin", "teacher"])))
    .orderBy(asc(institutions.name));
}

export async function institutionName(id: string | null) {
  if (!id) return null;
  const [row] = await db.select({ name: institutions.name, slug: institutions.slug }).from(institutions).where(eq(institutions.id, id));
  return row ?? null;
}

/** Members of the exam's institution register without the quiz's join code. */
export async function isExamInstitutionMember(examInstitutionId: string | null, userId: string): Promise<boolean> {
  return !!examInstitutionId && !!(await memberRole(examInstitutionId, userId));
}

/* ------------------------------------------------------------------ quiz reports */

/**
 * One institution quiz for its staff: every student member with their best graded attempt, rank and status,
 * plus a summary. null when the quiz isn't the institution's. Names only; no phone numbers or e-mails.
 */
export async function quizReport(institutionId: string, examId: string) {
  const [exam] = await db
    .select({ id: exams.id, slug: exams.slug, title: exams.title, locale: exams.locale, status: exams.status, startsAt: exams.startsAt, endsAt: exams.endsAt, passMarks: exams.passMarks, institutionId: exams.institutionId })
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);
  if (!exam || exam.institutionId !== institutionId) return null;
  const students = await db
    .select({ userId: users.id, name: users.name })
    .from(institutionMembers)
    .innerJoin(users, eq(users.id, institutionMembers.userId))
    .where(and(eq(institutionMembers.institutionId, institutionId), eq(institutionMembers.role, "student")))
    .orderBy(asc(users.name));
  const attempts = students.length
    ? await db
        .select({ userId: examAttempts.userId, status: examAttempts.status, totalScore: examAttempts.totalScore, maxScore: examAttempts.maxScore, submittedAt: examAttempts.submittedAt })
        .from(examAttempts)
        .where(and(eq(examAttempts.examId, examId), counted, inArray(examAttempts.userId, students.map((s) => s.userId))))
    : [];
  const report = buildQuizReport(
    students,
    attempts.flatMap((a) => (a.userId ? [{ ...a, userId: a.userId, status: String(a.status) }] : [])),
    exam.passMarks,
  );
  return { exam, ...report };
}
