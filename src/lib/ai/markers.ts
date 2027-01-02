import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiEvalRuns } from "@/lib/db/schema";
import { CHECKS_PROMPT_VERSION } from "@/lib/grading/grade-v2";
import { forget, memo } from "@/lib/memo";

/*
 * Which models may give marks: those whose latest test on answers judged by teachers passed, with the prompt in
 * use now. Made-up samples never open it. `subjects`: where it passed; `all`: it passed as a whole.
 */
export type Marker = { provider: string; model: string; all: boolean; subjects: string[] };

const KEY = "ai:markers";
export const forgetMarkers = () => forget(KEY);
export const markers = (): Promise<Marker[]> =>
  memo(KEY, 60_000, () =>
    db
      .selectDistinctOn([aiEvalRuns.provider, aiEvalRuns.model], { provider: aiEvalRuns.provider, model: aiEvalRuns.model, passed: aiEvalRuns.passed, subjects: aiEvalRuns.passedSubjects })
      .from(aiEvalRuns)
      .where(and(eq(aiEvalRuns.tool, "marking"), eq(aiEvalRuns.origin, "teacher"), eq(aiEvalRuns.promptVersion, CHECKS_PROMPT_VERSION), eq(aiEvalRuns.status, "done")))
      .orderBy(aiEvalRuns.provider, aiEvalRuns.model, desc(aiEvalRuns.createdAt)),
  ).then((rows) => rows.map((r) => ({ provider: r.provider, model: r.model, all: !!r.passed, subjects: r.subjects })));

/** In one subject, or (without one) in a question nobody has put under a subject. */
export const marksWith = (list: Marker[], provider: string, model: string, subject?: string): boolean => list.some((m) => m.provider === provider && m.model === model && (subject ? m.subjects.includes(subject) : m.all));
/** Unknown (the database didn't answer) is no. */
export const mayMark = async (provider: string, model: string, subject?: string): Promise<boolean> => marksWith(await markers().catch(() => []), provider, model, subject);
