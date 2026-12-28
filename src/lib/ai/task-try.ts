import "server-only";

import { aiImageSafety, aiTextSafety, completeJson } from "./index";
import { SAMPLES, sampleAsk, sampleResult, TASK_OF, type EvalRow } from "./samples";
import { TASKS, type Step, type TaskId } from "./tasks";

/* Trying a model on a job, for Admin → AI tasks. Only the written samples are sent, never anyone's words. */

/** A white 8×8 PNG. */
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEElEQVR4nGP4jwMwDC0JAEZnv0GjhjLvAAAAAElFTkSuQmCC";

export const samplesFor = (task: TaskId) => SAMPLES.filter((s) => TASK_OF[s.job] === task);

/** One sample on one model. */
export async function trySample(id: string, step: Step): Promise<EvalRow | null> {
  const s = SAMPLES.find((x) => x.id === id);
  if (!s) return null;
  const t0 = Date.now();
  try {
    const r = await completeJson({ ...sampleAsk(s), feature: "ai-test", model: step.model ?? undefined }, [step.provider]);
    return { id, ms: r.latencyMs, ...sampleResult(s, r.text) };
  } catch (err) {
    return { id, ms: Date.now() - t0, said: "", problem: (err instanceof Error ? err.message : String(err)).slice(0, 300) };
  }
}

/** Does this model answer at all for this job? Null when it does, else why not. Asked before a choice is saved. */
export async function tryStep(task: TaskId, step: Step): Promise<string | null> {
  if (TASKS[task].allowed.length > 0 && samplesFor(task).length) return (await trySample(samplesFor(task)[0].id, step))?.problem ?? null;
  if (task === "moderation_text") return (await aiTextSafety("Thank you, this helped me a lot.", step.model!)) ? null : "It gave no usable answer.";
  if (task === "moderation_image") return (await aiImageSafety(Uint8Array.from(atob(PNG), (c) => c.charCodeAt(0)).buffer, "image/png", step.model!)) ? null : "It couldn't read a picture.";
  try {
    const r = await completeJson({ system: "Reply with JSON only.", user: 'Reply with exactly {"ok":true}', maxOutputTokens: 200, feature: "ai-test", model: step.model ?? undefined }, [step.provider]);
    return /"ok"\s*:\s*true/.test(r.text) ? null : "It answered something else.";
  } catch (err) {
    return (err instanceof Error ? err.message : String(err)).slice(0, 300);
  }
}
