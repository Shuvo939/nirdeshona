import "server-only";

import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { gradingShadows } from "@/lib/db/schema";
import { CHECKS_PROMPT_VERSION } from "@/lib/grading/grade-v2";
import { setting } from "@/lib/settings";

import { gradeByChecks } from "./check-grader";
import { inShadow, type ShadowPair } from "./shadow-rules";

/*
 * Before marking by checks is switched on: a share of the practice answers (setting `grading.shadow`) is judged that
 * way too, after the student has got the usual mark. Nobody sees it but the owner, on Model test, and it costs the
 * student nothing. A failure here changes nothing.
 */

type Marked = {
  answerId: string;
  attemptId: string;
  question: { id: string; language: string; stem: string };
  parentStem?: string | null;
  maxScore: number;
  answer: string;
  /** What the student got. */
  score: number;
};

export async function shadowMark(a: Marked): Promise<void> {
  try {
    const share = await setting("grading.shadow");
    // Once checks give the real marks there is nothing left to compare.
    if (share <= 0 || (await setting("grading.v2")) > 0 || !inShadow(a.answerId, share)) return;
    const got = await gradeByChecks({ ...a, shadow: true });
    if (!got) return;
    await db
      .insert(gradingShadows)
      .values({
        answerId: a.answerId,
        questionId: a.question.id,
        promptVersion: CHECKS_PROMPT_VERSION,
        oldScore: a.score,
        maxScore: a.maxScore,
        ...(got.ok ? { provider: got.provider, model: got.model, newScore: got.score, unsure: got.needsReview, checks: got.checks } : { problem: got.reason.slice(0, 200) }),
      })
      .onConflictDoNothing();
  } catch (err) {
    console.warn("[grading shadow]", err instanceof Error ? err.message : err);
  }
}

/** Every compared answer of the newest prompt, with the teacher's mark where one looked. No name, no answer text. */
export async function shadowPairs(limit = 2000): Promise<ShadowPair[]> {
  return db.execute(sql`
    select s.answer_id as "answerId", s.question_id as "questionId", left(q.stem, 160) as stem, sub.name_en as subject,
           s.old_score::float8 as "oldScore", s.new_score::float8 as "newScore", s.max_score::float8 as "maxScore", s.unsure, s.problem,
           (select r.new_score::float8 from grading_reviews r where r.answer_id = s.answer_id order by r.created_at desc limit 1) as teacher
    from grading_shadows s join questions q on q.id = s.question_id left join subjects sub on sub.id = q.subject_id
    where s.prompt_version = ${CHECKS_PROMPT_VERSION}
    order by s.created_at desc limit ${limit}`);
}

/** Was this answer compared? (tests) */
export async function shadowOf(answerId: string) {
  const [r] = await db.select().from(gradingShadows).where(eq(gradingShadows.answerId, answerId));
  return r ?? null;
}
