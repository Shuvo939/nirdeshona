import "server-only";

import { inLiveExam } from "@/lib/exam/in-live";
import { releaseUse, reserveUse, type Feature } from "@/lib/plans";

import { AiBudgetError, completeJson, completeJsonWithFile, configuredProviders, fileReaderConfigured, type AiRequest } from "./index";
import { whoPays } from "./payer";

/*
 * The one way a learner's AI tool runs (PDF assistant, tutors, summary, writing, quiz, coach).
 * One use is taken from the plan before the call, so requests sent at the same moment can't go past
 * the limit, and given back when no usable answer came. Tools keep only their prompt and parser.
 * A tool with a saved result returns it before calling this. Platform work (exam grading, Disha,
 * translation, question making, autopilot) never comes here: it calls lib/ai directly.
 */

export type RunError = "exam" | "quota" | "busy" | "photo" | "unavailable" | "invalid";
export type RunResult<T> = { ok: true; value: T; remaining: number | null; source: "platform"; model: string } | { ok: false; error: RunError };

export async function runForUser<T>(job: {
  userId: string;
  /** The plan feature that is counted. */
  feature: Feature;
  photo?: ArrayBuffer;
  /** Built only when the call will really be made (retrieval and the like happen here). */
  request: () => AiRequest | Promise<AiRequest>;
  /** null = the answer can't be used ("invalid"): not counted. */
  parse: (text: string) => T | null;
  /** Keep the result; if this throws, the use is given back. */
  save?: (value: T) => Promise<void>;
}): Promise<RunResult<T>> {
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (job.photo && !fileReaderConfigured()) return { ok: false, error: "photo" };
  const inExam = await inLiveExam(job.userId);
  const use = inExam ? null : await reserveUse(job.userId, job.feature);
  // Connecting one's own AI comes later (docs/ROADMAP.md, Step 18): nobody has one ready yet.
  const payer = whoPays({ inExam, quotaLeft: !!use, ownReady: false });
  if (payer === "exam") return { ok: false, error: "exam" };
  if (!use) return { ok: false, error: "quota" };

  let done = false;
  try {
    const req = await job.request();
    let r;
    try {
      r = job.photo ? await completeJsonWithFile(req, { data: job.photo, mime: "image/jpeg" }) : await completeJson(req);
    } catch (err) {
      if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
      console.warn(`[${job.feature}]`, err instanceof Error ? err.message : err);
      return { ok: false, error: "unavailable" };
    }
    const value = job.parse(r.text);
    if (value === null) return { ok: false, error: "invalid" };
    await job.save?.(value);
    done = true;
    return { ok: true, value, remaining: use.remaining, source: "platform", model: r.model };
  } finally {
    if (!done) await releaseUse(use).catch((err) => console.error(`[${job.feature}] release`, err instanceof Error ? err.message : err));
  }
}
