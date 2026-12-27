import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { competitionCertificates, competitionEntries, examAttempts, exams, users } from "@/lib/db/schema";

import { isExamInstitutionMember } from "@/lib/institutions";

import type { CertRow } from "./institution-rank";
import { certKind, EntryInput, issueReadyAt, newJoinCode, normalizeCode, rankRows, registrationOpen, type Entry } from "./competition-rules";

/*
 * Competitions (Step 14): a live exam with registration, a merit list and verifiable certificates.
 * The phone number never leaves staff pages; the public merit list shows name, institution and score.
 */

export async function myEntry(examId: string, userId: string) {
  const [row] = await db.select().from(competitionEntries).where(and(eq(competitionEntries.examId, examId), eq(competitionEntries.userId, userId)));
  return row ?? null;
}

export type RegisterResult = { ok: true } | { error: "not_found" | "closed" | "invalid" | "started" | "code" };

/** Register (or correct the details) while registration is open and before the student starts. */
export async function register(examId: string, userId: string, input: unknown): Promise<RegisterResult> {
  const parsed = EntryInput.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const [exam] = await db.select({ mode: exams.mode, competition: exams.competition, status: exams.status, endsAt: exams.endsAt, joinCode: exams.joinCode, institutionId: exams.institutionId }).from(exams).where(eq(exams.id, examId));
  if (!exam || !exam.competition) return { error: "not_found" };
  if (!registrationOpen(exam)) return { error: "closed" };
  // An institution quiz: a new entry needs the class's join code (correcting an existing entry does not);
  // members of the institution the quiz is linked to need no code.
  if (exam.joinCode && !(await myEntry(examId, userId)) && !(await isExamInstitutionMember(exam.institutionId, userId))) {
    const code = normalizeCode((input as { code?: unknown } | null)?.code);
    if (code !== exam.joinCode) return { error: "code" };
  }
  const [started] = await db.select({ id: examAttempts.id }).from(examAttempts).where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId))).limit(1);
  if (started) return { error: "started" };
  const e: Entry = parsed.data;
  await db
    .insert(competitionEntries)
    .values({ examId, userId, ...e })
    .onConflictDoUpdate({ target: [competitionEntries.examId, competitionEntries.userId], set: { ...e, updatedAt: new Date() } });
  return { ok: true };
}

export async function entryCount(examId: string): Promise<number> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(competitionEntries).where(eq(competitionEntries.examId, examId));
  return n;
}

/** Staff view: every entrant with their best graded attempt and certificate (phone included). */
export async function entriesForStaff(examId: string) {
  return db.execute<{
    user_id: string;
    full_name: string;
    phone: string;
    institution: string;
    grade: string | null;
    created_at: string;
    email: string;
    score: number | null;
    max_score: number | null;
    status: string | null;
    rank: number | null;
    kind: string | null;
    serial: string | null;
  }>(sql`
    select e.user_id, e.full_name, e.phone, e.institution, e.grade, e.created_at, u.email,
           b.total_score as score, b.max_score, b.status, c.rank, c.kind, c.serial
    from competition_entries e
    join users u on u.id = e.user_id
    left join lateral (
      -- No score while an answer still waits for its mark.
      select case when a.status = 'graded' then a.total_score end as total_score, a.max_score, a.status from exam_attempts a
      where a.exam_id = e.exam_id and a.user_id = e.user_id
      order by (a.status = 'graded') desc, a.total_score desc limit 1
    ) b on true
    left join competition_certificates c on c.exam_id = e.exam_id and c.user_id = e.user_id
    where e.exam_id = ${examId}
    order by c.rank nulls last, e.created_at`);
}

export type IssueResult = { ok: true; issued: number; merit: number } | { error: string };

/**
 * Rank every entrant's best graded attempt (score, then time) and issue or update their certificates:
 * merit for the top meritCount, participation for the rest. Safe to run again after a regrade.
 */
export async function issueCertificates(examId: string, now = new Date()): Promise<IssueResult> {
  const [exam] = await db.select().from(exams).where(eq(exams.id, examId));
  if (!exam || exam.mode !== "live" || !exam.competition) return { error: "This is not a competition." };
  const ready = issueReadyAt(exam);
  if (!ready) return { error: "Set the exam's end time first." };
  if (now < ready) return { error: `Certificates can be issued after every attempt has ended (${ready.toISOString().slice(0, 16).replace("T", " ")} UTC).` };
  if (exam.resultPublishAt && now < exam.resultPublishAt) return { error: "Results are not published yet (result publish time)." };

  const [{ pending }] = await db.execute<{ pending: number }>(sql`
    select count(*)::int as pending from exam_attempts a
    join competition_entries e on e.exam_id = a.exam_id and e.user_id = a.user_id
    where a.exam_id = ${examId} and a.status in ('in_progress', 'submitted', 'grading')`);
  if (pending > 0) return { error: `${pending} attempt(s) are still being graded or need review. Finish them first.` };

  const best = await db.execute<{ user_id: string; score: number; max_score: number; time_ms: number; full_name: string; institution: string }>(sql`
    select distinct on (a.user_id) a.user_id, a.total_score as score, a.max_score,
           (extract(epoch from (a.submitted_at - a.started_at)) * 1000)::bigint as time_ms, e.full_name, e.institution
    from exam_attempts a
    join competition_entries e on e.exam_id = a.exam_id and e.user_id = a.user_id
    where a.exam_id = ${examId} and a.status = 'graded' and a.submitted_at is not null
    order by a.user_id, a.total_score desc, (a.submitted_at - a.started_at) asc`);
  if (best.length === 0) return { error: "No graded attempts from registered students yet." };

  const ranked = rankRows(best.map((r) => ({ ...r, userId: r.user_id, score: Number(r.score), timeMs: Number(r.time_ms) })));
  const of = ranked.length;
  const rows = ranked.map((r) => ({
    serial: makeSerial(),
    examId,
    userId: r.userId,
    kind: certKind(r.rank, exam.meritCount),
    rank: r.rank,
    of,
    score: r.score,
    maxScore: Number(r.max_score),
    nameOnCertificate: r.full_name,
    institution: r.institution,
    examTitle: exam.title,
  }));
  for (let i = 0; i < rows.length; i += 500) {
    await db
      .insert(competitionCertificates)
      .values(rows.slice(i, i + 500))
      .onConflictDoUpdate({
        target: [competitionCertificates.examId, competitionCertificates.userId],
        // The serial and issue date stay; the standing follows the latest grades.
        set: { kind: sql`excluded.kind`, rank: sql`excluded.rank`, of: sql`excluded.of`, score: sql`excluded.score`, maxScore: sql`excluded.max_score` },
      });
  }
  return { ok: true, issued: rows.length, merit: rows.filter((r) => r.kind === "merit").length };
}

function makeSerial() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `NC-${new Date().getFullYear()}-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

export type MeritRow = { rank: number; name: string; institution: string; score: number; maxScore: number; serial: string; userId: string };

/** The public merit list (top meritCount), once certificates are out. */
export async function meritList(examId: string): Promise<MeritRow[]> {
  return db
    .select({
      rank: competitionCertificates.rank,
      name: competitionCertificates.nameOnCertificate,
      institution: competitionCertificates.institution,
      score: competitionCertificates.score,
      maxScore: competitionCertificates.maxScore,
      serial: competitionCertificates.serial,
      userId: competitionCertificates.userId,
    })
    .from(competitionCertificates)
    .where(and(eq(competitionCertificates.examId, examId), eq(competitionCertificates.kind, "merit")))
    .orderBy(asc(competitionCertificates.rank), asc(competitionCertificates.nameOnCertificate));
}

export async function myCompetitionCertificate(examId: string, userId: string) {
  const [row] = await db
    .select()
    .from(competitionCertificates)
    .where(and(eq(competitionCertificates.examId, examId), eq(competitionCertificates.userId, userId)));
  return row ?? null;
}

export async function getCompetitionCertificate(serial: string) {
  const [row] = await db
    .select({
      cert: competitionCertificates,
      slug: exams.slug,
      locale: exams.locale,
      meritCount: exams.meritCount,
      examDate: exams.startsAt,
      recipientUsername: users.username,
    })
    .from(competitionCertificates)
    .innerJoin(exams, eq(exams.id, competitionCertificates.examId))
    .leftJoin(users, eq(users.id, competitionCertificates.userId))
    .where(eq(competitionCertificates.serial, serial));
  return row ?? null;
}

/** Every competition certificate a student holds, newest first. */
export async function myCompetitionCertificates(userId: string) {
  return db
    .select({ cert: competitionCertificates, slug: exams.slug })
    .from(competitionCertificates)
    .innerJoin(exams, eq(exams.id, competitionCertificates.examId))
    .where(eq(competitionCertificates.userId, userId))
    .orderBy(desc(competitionCertificates.issuedAt));
}


/* ------------------------------------------------------------------ institution quizzes */

/** The competition a join code opens (only while it can still be joined), or null. */
export async function examByJoinCode(input: unknown) {
  const code = normalizeCode(input);
  if (!code) return null;
  const [row] = await db
    .select({ slug: exams.slug, locale: exams.locale, mode: exams.mode, competition: exams.competition, status: exams.status, endsAt: exams.endsAt })
    .from(exams)
    .where(eq(exams.joinCode, code));
  return row && row.competition && registrationOpen(row) ? { slug: row.slug, code } : null;
}

/** A unique-index violation (postgres.js puts the code on the error, Drizzle on its cause). */
const uniqueClash = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return err?.code === "23505" || err?.cause?.code === "23505";
};

/** Turn an exam into an institution quiz (new code), give it a fresh code, or make it public again. */
export async function setJoinCode(examId: string, on: boolean): Promise<string | null> {
  if (!on) {
    await db.update(exams).set({ joinCode: null }).where(eq(exams.id, examId));
    return null;
  }
  // A clash is one in ~900 million per existing code; retry a few times anyway.
  for (let i = 0; i < 5; i++) {
    const code = newJoinCode();
    const done = await db
      .update(exams)
      .set({ joinCode: code })
      .where(eq(exams.id, examId))
      .then(() => true)
      .catch((e: unknown) => (uniqueClash(e) ? false : Promise.reject(e)));
    if (done) return code;
  }
  throw new Error("could not make a unique join code");
}

/** Every issued certificate's institution and score (no names), for the institution ranking. */
export async function institutionRows(examId: string): Promise<CertRow[]> {
  return db
    .select({ institution: competitionCertificates.institution, score: competitionCertificates.score, maxScore: competitionCertificates.maxScore, kind: competitionCertificates.kind })
    .from(competitionCertificates)
    .where(eq(competitionCertificates.examId, examId));
}
