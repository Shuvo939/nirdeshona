"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { startRun, stopRun } from "@/lib/ai/eval";
import { EVAL_TOOLS } from "@/lib/ai/eval/jobs";
import { OWN_IDS, type OwnProvider } from "@/lib/ai/own-rules";
import { logActivity } from "@/lib/audit";
import { actionUser, ActionError, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { aiEvalItems, aiEvalSamples, type RubricCriterion } from "@/lib/db/schema";
import { approvedRubric, draftChecks, saveChecks } from "@/lib/grading/checks-admin";
import { allChecks } from "@/lib/grading/checks";
import { stripPersonal } from "@/lib/help/agent-core";

/* Marking checks (platform teachers and up) and the model test (owner). */

const CHECKS = "/[lang]/admin/questions/checks";
const MODELS = "/[lang]/admin/ai/models";

/** Platform staff only: checks decide other people's marks. */
async function staff() {
  const user = await actionUser("teacher");
  if (user.instructorOnly) throw new ActionError("forbidden");
  return user;
}

const text = z.string().trim();
const Check = z.object({
  id: text.min(1).max(20),
  text: text.min(3, "Write what the check looks for").max(400),
  marks: z.number().positive().max(100),
  partialWhen: text.max(300).nullish().transform((v) => v || null),
  accept: z.array(text.max(200)).max(12).transform((l) => l.filter(Boolean)),
  reject: z.array(text.max(200)).max(12).transform((l) => l.filter(Boolean)),
  dependsOn: text.max(20).nullish().transform((v) => v || null),
});
const Save = z.object({
  questionId: z.uuid(),
  base: z.uuid(),
  approve: z.boolean(),
  criteria: z.array(z.object({ name: text.min(1).max(200), maxScore: z.number().positive(), description: z.string().optional(), checks: z.array(Check).min(1, "Every criterion needs a check").max(20) })).min(1).max(20),
});

export async function saveRubricChecks(input: unknown): Promise<ActionState> {
  const user = await staff();
  const p = Save.safeParse(input);
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;
  const criteria: RubricCriterion[] = v.criteria.map((c) => ({ ...c, checks: c.checks.map(({ accept, reject, ...k }) => ({ ...k, ...(accept.length ? { accept } : {}), ...(reject.length ? { reject } : {}) })) }));
  const r = await saveChecks({ questionId: v.questionId, base: v.base, criteria, approve: v.approve, userId: user.id });
  if ("error" in r) return r;
  await logActivity(user.id, v.approve ? "rubric.checks.approve" : "rubric.checks.save", { type: "question", id: v.questionId });
  revalidatePath(CHECKS, "layout");
  return { ok: true };
}

export async function draftRubricChecks(questionId: string): Promise<ActionState> {
  const user = await staff();
  if (!z.uuid().safeParse(questionId).success) return { error: "Not found" };
  try {
    const r = await draftChecks(questionId, user.id);
    if ("error" in r) return r;
  } catch {
    return { error: "The AI isn't answering now. Try again in a minute." };
  }
  await logActivity(user.id, "rubric.checks.draft", { type: "question", id: questionId });
  revalidatePath(CHECKS, "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ answers judged by teachers */

const Verdicts = z.record(z.string(), z.enum(["met", "partial", "not_met"]));

/** Every check judged, and "partial" only where the check allows it. */
function verdictsProblem(criteria: RubricCriterion[], v: z.infer<typeof Verdicts>): string | null {
  const checks = allChecks(criteria);
  if (checks.some((c) => !v[c.id]) || Object.keys(v).length !== checks.length) return "Judge every check.";
  const wrong = checks.find((c) => v[c.id] === "partial" && !c.partialWhen);
  return wrong ? `Check ${wrong.id} has no half marks.` : null;
}

export async function addEvalSample(input: unknown): Promise<ActionState> {
  const user = await staff();
  const p = z.object({ questionId: z.uuid(), answer: text.min(1, "Paste the answer").max(8000), verdicts: Verdicts }).safeParse(input);
  if (!p.success) return { error: p.error.issues[0].message };
  const at = await approvedRubric(p.data.questionId);
  if (!at) return { error: "Approve this question's checks first." };
  const problem = verdictsProblem(at.rubric.criteria, p.data.verdicts);
  if (problem) return { error: problem };
  const [row] = await db
    .insert(aiEvalSamples)
    .values({ questionId: p.data.questionId, rubricId: at.rubric.id, subject: at.subject ?? "general", answer: stripPersonal(p.data.answer), first: p.data.verdicts, firstBy: user.id })
    .returning({ id: aiEvalSamples.id });
  await logActivity(user.id, "eval.sample.add", { type: "eval_sample", id: row.id });
  revalidatePath(CHECKS, "layout");
  return { ok: true };
}

/** The second teacher's own judgement. Alike: final. Different: `settle` records what was agreed after talking. */
export async function judgeEvalSample(input: unknown): Promise<ActionState> {
  const user = await staff();
  const p = z.object({ id: z.uuid(), verdicts: Verdicts, settle: z.boolean().default(false) }).safeParse(input);
  if (!p.success) return { error: "Judge every check." };
  const { id, verdicts, settle } = p.data;
  const [s] = await db.select().from(aiEvalSamples).where(eq(aiEvalSamples.id, id));
  const at = s && (await approvedRubric(s.questionId));
  if (!s || !at || at.rubric.id !== s.rubricId) return { error: "This question's checks changed after the answer was judged. Add the answer again." };
  const problem = verdictsProblem(at.rubric.criteria, verdicts);
  if (problem) return { error: problem };
  if (settle) {
    if (!s.second) return { error: "A second teacher judges it first." };
    await db.update(aiEvalSamples).set({ final: verdicts }).where(eq(aiEvalSamples.id, id));
  } else {
    if (s.firstBy === user.id) return { error: "Someone else must give the second judgement." };
    const same = Object.entries(verdicts).every(([k, v]) => s.first[k] === v);
    const done = await db
      .update(aiEvalSamples)
      .set({ second: verdicts, secondBy: user.id, final: same ? verdicts : null })
      .where(and(eq(aiEvalSamples.id, id), isNull(aiEvalSamples.second)))
      .returning({ id: aiEvalSamples.id });
    if (!done.length) return { error: "It already has a second judgement." };
  }
  await logActivity(user.id, "eval.sample.judge", { type: "eval_sample", id });
  revalidatePath(CHECKS, "layout");
  return { ok: true };
}

export async function removeEvalSample(id: string): Promise<ActionState> {
  const user = await staff();
  if (!z.uuid().safeParse(id).success) return { error: "Not found" };
  await db.update(aiEvalSamples).set({ active: false }).where(and(eq(aiEvalSamples.id, id), ne(aiEvalSamples.active, false)));
  await logActivity(user.id, "eval.sample.remove", { type: "eval_sample", id });
  revalidatePath(CHECKS, "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ the model test */

export async function startModelTest(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("super_admin");
  const p = z
    .object({ provider: z.enum(OWN_IDS as [OwnProvider, ...OwnProvider[]]), model: text.regex(/^[\w./:-]{3,100}$/, "Write the model's exact name"), tools: z.array(z.enum(EVAL_TOOLS)).min(1, "Pick at least one tool"), origin: z.enum(["fixture", "teacher"]) })
    .safeParse({ provider: form.get("provider"), model: form.get("model"), tools: form.getAll("tools"), origin: form.get("origin") });
  if (!p.success) return { error: p.error.issues[0].message };
  const { tools, ...v } = p.data;
  for (const tool of v.origin === "teacher" ? tools.filter((t) => t === "marking") : tools) {
    const r = await startRun({ ...v, tool }, user.id);
    if ("error" in r) return r;
    await logActivity(user.id, "eval.start", { type: "eval_run", id: r.id }, { model: v.model, tool });
  }
  revalidatePath(MODELS, "page");
  return { ok: true };
}

export async function stopModelTest(id: string): Promise<ActionState> {
  const user = await actionUser("super_admin");
  if (!z.uuid().safeParse(id).success) return { error: "Not found" };
  await stopRun(id);
  await logActivity(user.id, "eval.stop", { type: "eval_run", id });
  revalidatePath(MODELS, "page");
  return { ok: true };
}

/** A person read this answer of a tool and found it good, or not. */
export async function approveEvalAnswer(id: string, approved: boolean): Promise<ActionState> {
  await actionUser("super_admin");
  if (!z.uuid().safeParse(id).success) return { error: "Not found" };
  await db.update(aiEvalItems).set({ approved }).where(eq(aiEvalItems.id, id));
  revalidatePath(MODELS, "page");
  return { ok: true };
}
