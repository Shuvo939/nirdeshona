import "server-only";

import { and, count, desc, eq, gt, gte, isNull, or, sql } from "drizzle-orm";

import { dhakaToday } from "@/lib/circulars/rules";
import { db } from "@/lib/db";
import { surveyResponses, surveys } from "@/lib/db/schema";

import { acceptsResponses, buildResults, GUEST_PER_DAY, isText, type QuestionResult, type SurveyAnswer } from "./rules";

const DAY = 24 * 60 * 60 * 1000;
const rows = async <T>(s: ReturnType<typeof sql>) => [...(await db.execute(s))] as T[];

export type Survey = typeof surveys.$inferSelect;

/* ------------------------------------------------------------------ public */

/** Surveys taking answers today, newest first. */
export async function listOpenSurveys(today = dhakaToday()) {
  return db
    .select({
      id: surveys.id,
      slug: surveys.slug,
      titleBn: surveys.titleBn,
      titleEn: surveys.titleEn,
      audience: surveys.audience,
      closesOn: surveys.closesOn,
      questions: sql<number>`jsonb_array_length(${surveys.questions})`,
      responses: sql<number>`(select count(*)::int from ${surveyResponses} r where r.survey_id = ${surveys.id})`,
    })
    .from(surveys)
    .where(and(eq(surveys.status, "open"), or(isNull(surveys.closesOn), gte(surveys.closesOn, today))))
    .orderBy(desc(surveys.createdAt));
}

/** A survey by address: open or closed ones for everyone, drafts only for staff. */
export async function getSurvey(slug: string, staff: boolean): Promise<Survey | null> {
  const [s] = await db.select().from(surveys).where(eq(surveys.slug, slug)).limit(1);
  if (!s || (s.status === "draft" && !staff)) return null;
  return s;
}

export async function hasAnswered(surveyId: string, userId: string): Promise<boolean> {
  const [r] = await db.select({ id: surveyResponses.id }).from(surveyResponses).where(and(eq(surveyResponses.surveyId, surveyId), eq(surveyResponses.userId, userId))).limit(1);
  return !!r;
}

export type RespondResult = "ok" | "closed" | "sign_in" | "duplicate" | "rate_limited";

/** Stores one response (answers already validated against the survey's questions). */
export async function submitResponse(s: Pick<Survey, "id" | "status" | "closesOn" | "audience">, answers: Record<string, SurveyAnswer>, meta: { userId: string | null; ipHash: string | null }): Promise<RespondResult> {
  if (!acceptsResponses(s, dhakaToday())) return "closed";
  if (s.audience === "members" && !meta.userId) return "sign_in";
  if (meta.userId) {
    const done = await db.insert(surveyResponses).values({ surveyId: s.id, userId: meta.userId, answers }).onConflictDoNothing().returning({ id: surveyResponses.id });
    return done.length ? "ok" : "duplicate";
  }
  if (meta.ipHash) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(surveyResponses)
      .where(and(eq(surveyResponses.surveyId, s.id), eq(surveyResponses.ipHash, meta.ipHash), gt(surveyResponses.createdAt, new Date(Date.now() - DAY))));
    if (n >= GUEST_PER_DAY) return "rate_limited";
  }
  await db.insert(surveyResponses).values({ surveyId: s.id, ipHash: meta.ipHash, answers });
  return "ok";
}

/** Totals per question: choice and rating counts in SQL, plus how many responses answered each question. */
export async function surveyResults(s: Pick<Survey, "id" | "questions">): Promise<{ total: number; results: QuestionResult[] }> {
  const counted = s.questions.filter((q) => !isText(q.kind)).map((q) => q.id);
  const [grouped, answered, [{ total }]] = await Promise.all([
    counted.length
      ? rows<{ qid: string; v: string; n: number }>(sql`
          select q.key as qid, coalesce(e.v, q.value #>> '{}') as v, count(*)::int as n
          from ${surveyResponses} r
          cross join lateral jsonb_each(r.answers) q
          left join lateral jsonb_array_elements_text(case when jsonb_typeof(q.value) = 'array' then q.value else '[]'::jsonb end) e(v) on true
          where r.survey_id = ${s.id}
            and q.key in (${sql.join(counted.map((c) => sql`${c}`), sql`, `)})
            and not (jsonb_typeof(q.value) = 'array' and e.v is null)
          group by 1, 2`)
      : Promise.resolve([]),
    rows<{ qid: string; n: number }>(sql`
      select q.key as qid, count(*)::int as n
      from ${surveyResponses} r cross join lateral jsonb_object_keys(r.answers) q(key)
      where r.survey_id = ${s.id}
      group by 1`),
    db.select({ total: count() }).from(surveyResponses).where(eq(surveyResponses.surveyId, s.id)),
  ]);
  return { total, results: buildResults(s.questions, grouped, Object.fromEntries(answered.map((a) => [a.qid, a.n]))) };
}

export async function surveySitemap() {
  return db.select({ slug: surveys.slug, updatedAt: surveys.updatedAt }).from(surveys).where(eq(surveys.status, "open")).limit(1000);
}

/* ------------------------------------------------------------------ admin */

export async function listSurveysAdmin() {
  return db
    .select({ s: surveys, responses: sql<number>`(select count(*)::int from ${surveyResponses} r where r.survey_id = ${surveys.id})` })
    .from(surveys)
    .orderBy(desc(surveys.createdAt));
}

export async function getSurveyAdmin(id: string): Promise<Survey | null> {
  const [s] = await db.select().from(surveys).where(eq(surveys.id, id)).limit(1);
  return s ?? null;
}

export async function responseCount(surveyId: string): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(surveyResponses).where(eq(surveyResponses.surveyId, surveyId));
  return n;
}

/** Latest written answers to one text question (staff only). */
export async function textAnswers(surveyId: string, qid: string, limit = 100) {
  return rows<{ v: string; at: Date }>(sql`
    select r.answers ->> ${qid} as v, r.created_at as at
    from ${surveyResponses} r
    where r.survey_id = ${surveyId} and r.answers ? ${qid}
    order by r.created_at desc
    limit ${limit}`);
}

/** Every response for the CSV export (no user ids or IP hashes). */
export async function exportResponses(surveyId: string) {
  return db.select({ answers: surveyResponses.answers, createdAt: surveyResponses.createdAt, member: sql<boolean>`${surveyResponses.userId} is not null` }).from(surveyResponses).where(eq(surveyResponses.surveyId, surveyId)).orderBy(surveyResponses.createdAt).limit(20000);
}
