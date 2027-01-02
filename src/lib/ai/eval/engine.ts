import { repairNote, type JsonSchema, type Problem } from "@/lib/ai/contract";

/*
 * One reading in a model test (pure): the request exactly as a learner's tool would send it, the same checks, and
 * the same single retry. The call itself is passed in, so the site and a script on a PC run the same thing.
 */

export type EvalRequest = { system: string; user: string; temperature: number; maxOutputTokens: number; schema: JsonSchema };
export type EvalReply = { text: string; inputTokens?: number; outputTokens?: number; latencyMs?: number };
export type EvalJob<T> = {
  /** Name of the sample. */
  key: string;
  subject: string;
  request: EvalRequest;
  read: (text: string) => { value: T | null; problems: Problem[] };
};
export type EvalOutcome<T> = { valid: boolean; firstTry: boolean; problems: string[]; value: T | null; text: string; inputTokens: number; outputTokens: number; latencyMs: number };

const usable = (r: { value: unknown; problems: Problem[] }) => r.value !== null && r.problems.every((p) => p.minor);

export async function readOnce<T>(job: EvalJob<T>, ask: (r: EvalRequest) => Promise<EvalReply>): Promise<EvalOutcome<T>> {
  const spent = { inputTokens: 0, outputTokens: 0, latencyMs: 0 };
  const call = async (r: EvalRequest) => {
    const res = await ask(r);
    spent.inputTokens += res.inputTokens ?? 0;
    spent.outputTokens += res.outputTokens ?? 0;
    spent.latencyMs += res.latencyMs ?? 0;
    return res.text;
  };
  const text = await call(job.request);
  const first = job.read(text);
  const problems = first.problems.map((p) => p.code);
  if (!first.problems.length && first.value !== null) return { valid: true, firstTry: true, problems, value: first.value, text, ...spent };
  if (first.problems.some((p) => p.stop)) return { valid: false, firstTry: false, problems, value: null, text, ...spent };
  const again = await call({ ...job.request, user: job.request.user + repairNote(text, first.problems) });
  const second = job.read(again);
  if (usable(second)) return { valid: true, firstTry: usable(first), problems, value: second.value, text: again, ...spent };
  if (usable(first)) return { valid: true, firstTry: true, problems, value: first.value, text, ...spent };
  return { valid: false, firstTry: false, problems: [...problems, ...second.problems.map((p) => p.code)], value: null, text: again, ...spent };
}
