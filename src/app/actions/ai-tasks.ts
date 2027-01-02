"use server";

import { setSuggested } from "@/lib/ai/own";
import { modelName, SUGGESTED, type OwnProvider, type Suggested } from "@/lib/ai/own-rules";
import type { EvalRow } from "@/lib/ai/samples";
import { cleanStep, isTask, type Step } from "@/lib/ai/tasks";
import { setTask, undoTask } from "@/lib/ai/task-store";
import { samplesFor, trySample, tryStep } from "@/lib/ai/task-try";
import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { rateLimited } from "@/lib/edge";

/* Admin → AI tasks (super admin): which model does which job. */

const name = (s: Step | null) => (s ? `${s.provider} ${s.model ?? "(site's model)"}` : "usual");

export async function saveAiTask(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const task = String(form.get("task") ?? "");
  if (!isTask(task)) return { error: "No such job." };
  const provider = String(form.get("provider") ?? "");
  const step = cleanStep(task, provider, String(form.get("model") ?? "").trim());
  if (!step) return { fieldErrors: { model: provider === "workers-ai" ? "Write it like @cf/openai/gpt-oss-20b." : "Write it like gemini-3.1-flash-lite, or leave it empty." } };
  const bad = await tryStep(task, step);
  if (bad) return { error: `Not saved. The model was tried once and failed: ${bad}` };
  await setTask(task, step, me.id);
  await logActivity(me.id, "ai.task.set", { type: "ai_task", id: task }, { to: name(step) });
  return { ok: true };
}

/** The model suggested to members who connect their own account. Empty: back to the built-in name. */
export async function saveOwnModel(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const key = String(form.get("key") ?? "");
  if (!Object.hasOwn(SUGGESTED, key)) return { error: "No such choice." };
  const model = String(form.get("model") ?? "").trim() || null;
  if (model && !modelName(key.split(":")[0] as OwnProvider, model)) return { fieldErrors: { model: "Write the exact name, as the company does. No “latest” and no automatic router." } };
  if (key === "openrouter:free" && model && !model.endsWith(":free")) return { fieldErrors: { model: "A free model on OpenRouter ends in :free." } };
  await setSuggested(key as Suggested, model, me.id);
  await logActivity(me.id, "ai.task.set", { type: "ai_task", id: `own:${key}` }, { to: model ?? "usual" });
  return { ok: true };
}

export async function undoAiTask(task: string): Promise<{ error?: string }> {
  const me = await actionUser("super_admin");
  if (!isTask(task)) return { error: "No such job." };
  const to = await undoTask(task, me.id);
  await logActivity(me.id, "ai.task.back", { type: "ai_task", id: task }, { to: name(to) });
  return {};
}

export async function usualAiTask(task: string): Promise<{ error?: string }> {
  const me = await actionUser("super_admin");
  if (!isTask(task)) return { error: "No such job." };
  await setTask(task, null, me.id);
  await logActivity(me.id, "ai.task.back", { type: "ai_task", id: task }, { to: "usual" });
  return {};
}

/** A few of the written samples on one model; the page asks part by part. */
export async function checkAiTask(task: string, provider: string, model: string, ids: string[]): Promise<{ rows?: EvalRow[]; error?: string }> {
  const me = await actionUser("super_admin");
  const step = isTask(task) ? cleanStep(task, provider, model) : null;
  if (!step || !isTask(task)) return { error: "That model can't do this job." };
  const mine = samplesFor(task).map((s) => s.id);
  const asked = ids.filter((id) => mine.includes(id)).slice(0, 5);
  if (await rateLimited("normal", `ai-check:${me.id}`)) return { error: "Too many at once. Wait a minute and press again." };
  const rows = await Promise.all(asked.map((id) => trySample(id, step)));
  return { rows: rows.filter((r) => r !== null) };
}
