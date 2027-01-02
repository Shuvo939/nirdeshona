import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { repairNote } from "@/lib/ai/contract";
import { db } from "@/lib/db";
import { questions, rubrics, subjects, type RubricCriterion } from "@/lib/db/schema";
import { bindings } from "@/lib/env";
import { setting } from "@/lib/settings";

import { checksProblem, sameCriteria } from "./checks";
import { draftPrompt, DRAFT_SCHEMA, readDraft } from "./checks-draft";

/* The checks of written questions (/admin/questions/checks): how far they are, the worklist, AI drafts, saving and approving. */

export const CHECK_STATES = ["none", "draft", "approved"] as const;
export type CheckState = (typeof CHECK_STATES)[number];

/** Written questions in use with their newest rubric. Passages and stimuli aren't answered themselves, so they don't count. */
const worklist = sql`
  select q.id, q.stem, q.type::text as type, q.marks::float as marks, s.slug as subject, s.name_en as subject_name, r.id as rubric_id, r.criteria, r.checks_status,
    case when r.id is null or exists (select 1 from jsonb_array_elements(r.criteria) c where jsonb_array_length(coalesce(nullif(c->'checks', 'null'), '[]')) = 0) or jsonb_array_length(r.criteria) = 0 then 'none'
      when r.checks_status = 'approved' then 'approved' else 'draft' end as state,
    coalesce((select max((c->>'maxScore')::numeric) from jsonb_array_elements(r.criteria) c), 0)::float as biggest
  from questions q
  left join subjects s on s.id = q.subject_id
  left join lateral (select * from rubrics x where x.question_id = q.id order by x.version desc limit 1) r on true
  where q.status = 'active' and q.evaluation in ('ai', 'hybrid') and q.type not in ('creative', 'comprehension')`;

export type CheckRow = { id: string; stem: string; type: string; marks: number; subject: string | null; subject_name: string | null; state: CheckState; biggest: number };

export async function checksProgress(): Promise<{ subject: string | null; name: string | null; none: number; draft: number; approved: number }[]> {
  return db.execute(sql`with w as (${worklist}) select subject, max(subject_name) as name, count(*) filter (where state = 'none')::int as none, count(*) filter (where state = 'draft')::int as draft, count(*) filter (where state = 'approved')::int as approved from w group by subject order by count(*) desc`);
}

/** Biggest criteria first (they are the hardest to mark alike), then grammar, then the rest. */
export async function checksList(f: { state?: CheckState; subject?: string; page: number; per: number }): Promise<(CheckRow & { total: number })[]> {
  return db.execute(sql`with w as (${worklist}) select id, stem, type, marks, subject, subject_name, state, biggest, count(*) over ()::int as total from w
    where ${f.state ? sql`state = ${f.state}` : sql`true`} and ${f.subject ? sql`subject = ${f.subject}` : sql`true`}
    order by (biggest > 1) desc, (type = 'grammar') desc, subject, id limit ${f.per} offset ${(f.page - 1) * f.per}`);
}

export async function rubricForChecks(questionId: string) {
  const [q] = await db.select({ q: questions, subject: subjects.slug }).from(questions).leftJoin(subjects, eq(subjects.id, questions.subjectId)).where(eq(questions.id, questionId));
  if (!q) return null;
  const [[rubric], [parent]] = await Promise.all([
    db.select().from(rubrics).where(eq(rubrics.questionId, questionId)).orderBy(desc(rubrics.version)).limit(1),
    q.q.parentId ? db.select({ stem: questions.stem }).from(questions).where(eq(questions.id, q.q.parentId)) : Promise.resolve([]),
  ]);
  return { question: q.q, subject: q.subject ?? "general", rubric: rubric ?? null, parentStem: parent?.stem ?? null };
}

/** Save checks as a new rubric version (older marks keep theirs). `base` = the version they were written on. */
export async function saveChecks(input: { questionId: string; base: string; criteria: RubricCriterion[]; approve: boolean; userId: string | null }): Promise<{ ok: true } | { error: string }> {
  return db.transaction(async (tx) => {
    const [q] = await tx.select({ marks: questions.marks }).from(questions).where(eq(questions.id, input.questionId)).for("update");
    const [last] = await tx.select().from(rubrics).where(eq(rubrics.questionId, input.questionId)).orderBy(desc(rubrics.version)).limit(1);
    if (!q || !last) return { error: "This question has no rubric." };
    if (last.id !== input.base) return { error: "The rubric was changed in the meantime. Reload the page." };
    const problem = checksProblem(input.criteria, Number(q.marks));
    if (problem) return { error: problem };
    const status = input.approve ? { checksStatus: "approved" as const, checksApprovedBy: input.userId, checksApprovedAt: new Date() } : { checksStatus: "draft" as const, checksApprovedBy: null, checksApprovedAt: null };
    if (sameCriteria(last.criteria, input.criteria)) await tx.update(rubrics).set(status).where(eq(rubrics.id, last.id));
    else {
      const { modelAnswer, keyPoints, acceptedAlternatives, deductions, questionId, version } = last;
      await tx.insert(rubrics).values({ questionId, version: version + 1, modelAnswer, keyPoints, acceptedAlternatives, deductions, criteria: input.criteria, createdBy: input.userId, ...status });
    }
    return { ok: true as const };
  });
}

/** Ask the AI for a draft and save it as one. Existing checks are never overwritten here. */
export async function draftChecks(questionId: string, userId: string | null): Promise<{ ok: true } | { error: string }> {
  const d = await rubricForChecks(questionId);
  if (!d?.rubric?.criteria.length) return { error: "This question has no marking criteria." };
  if (d.rubric.criteria.some((c) => c.checks?.length)) return { error: "This question already has checks." };
  const input = { stem: d.question.stem, parentStem: d.parentStem, modelAnswer: d.rubric.modelAnswer, keyPoints: d.rubric.keyPoints, acceptedAlternatives: d.rubric.acceptedAlternatives, deductions: d.rubric.deductions, marks: Number(d.question.marks), criteria: d.rubric.criteria };
  const req = { ...draftPrompt(input), schema: DRAFT_SCHEMA, temperature: 0.2, maxOutputTokens: 4000, feature: "checks-draft" };
  const first = await completeJson(req);
  let got = readDraft(first.text, input);
  if (!got.ok) got = readDraft((await completeJson({ ...req, user: req.user + repairNote(first.text, got.problems) })).text, input);
  if (!got.ok) return { error: "The AI's draft didn't add up. Write the checks by hand." };
  return saveChecks({ questionId, base: d.rubric.id, criteria: got.criteria, approve: false, userId });
}

const DRAFTS_PER_STEP = 5;

/** Draft up to `left` questions that have none, a few per queue message. Returns how many were drafted now. */
export async function draftMissing(left: number, skip: string[] = []): Promise<number> {
  if (left <= 0 || !configuredProviders().length) return 0;
  const rows = (await checksList({ state: "none", page: 1, per: DRAFTS_PER_STEP + skip.length })).filter((r) => !skip.includes(r.id)).slice(0, Math.min(DRAFTS_PER_STEP, left));
  let made = 0;
  const failed = [...skip];
  for (const r of rows) {
    try {
      const d = await draftChecks(r.id, null);
      if ("error" in d) failed.push(r.id);
      else made++;
    } catch (err) {
      console.warn("[checks] draft:", err instanceof Error ? err.message.slice(0, 200) : err);
      // Out of budget or the AI is down: the next maintenance run goes on.
      if (err instanceof AiBudgetError) return made;
      failed.push(r.id);
    }
  }
  const rest = left - rows.length;
  if (rows.length && rest > 0) await bindings().QGEN_QUEUE?.send({ draftChecks: rest, skip: failed.slice(-50) });
  return made;
}

/** With the 3-hourly maintenance: drafts for new questions, as many as the setting allows. */
export async function draftWaiting(): Promise<void> {
  const n = await setting("grading.autoDraft");
  if (n > 0) await draftMissing(n);
}

/** For adding a teacher-judged sample: only questions whose checks are approved. */
export const approvedRubric = (questionId: string) =>
  db
    .select({ rubric: rubrics, subject: subjects.slug, stem: questions.stem, parentId: questions.parentId })
    .from(rubrics)
    .innerJoin(questions, eq(questions.id, rubrics.questionId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(and(eq(rubrics.questionId, questionId), eq(rubrics.checksStatus, "approved")))
    .orderBy(desc(rubrics.version))
    .limit(1)
    .then((r) => r[0] ?? null);
