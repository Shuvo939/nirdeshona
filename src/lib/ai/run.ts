import "server-only";

import { keepCharge, refundCharge, takeCredits, type Action, type Consent, type Standing } from "@/lib/credits";
import { inLiveExam } from "@/lib/exam/in-live";
import { setting } from "@/lib/settings";

import { problemsOf, repairNote, type Contract, type Problem } from "./contract";
import { AiBudgetError, completeJson, completeJsonWithFile, configuredProviders, fileReaderConfigured, type AiRequest, type AiResponse } from "./index";
import { completeOwn, OwnAiError, ownFor } from "./own";
import type { OwnErrorCode } from "./own-rules";
import { whoPays } from "./payer";
import { mendTex } from "./tex";

/*
 * The one way a learner's AI tool runs (PDF assistant, tutors, summary, writing, quiz, coach).
 * The job's credits (lib/credits) are held before the call, so requests sent at the same moment can't
 * spend the same ones, and given back when no usable answer came. Tools keep their prompt and parser, and a
 * contract (lib/ai/contract.ts) with the settings and the checks. While the checks are switched on
 * (Admin → Settings → "Check AI answers"), a reply that fails them is sent back once with the
 * reasons, and a second failure is "rejected": not shown, not counted.
 * When the credits are used up, or the person chose it, their own AI account answers (lib/ai/own): nothing is
 * charged, and a failure there is theirs to see, never tried again with our key. Ours failing never moves
 * to theirs by itself either.
 * A tool with a saved result returns it before calling this. Platform work (exam grading, Disha,
 * translation, question making, autopilot) never comes here: it calls lib/ai directly.
 */

/** "limit": the person's own ceiling on spending. "price": they said yes to a lower price, or to none. */
export type RunError = "exam" | "quota" | "limit" | "price" | "busy" | "photo" | "unavailable" | "invalid" | "rejected" | `own_${OwnErrorCode}`;
export type RunResult<T> = { ok: true; value: T; remaining: number | null; /** Credits really taken for it now: 0 from their own AI, or when it was paid before. */ cost: number; /** What needs no asking after this one. */ stands: Standing | null; source: "platform" | "user"; /** Who answered; with "user" it is the company of their own account. */ provider: string; model: string; /** The use in credit_charges, so a wrong answer can be given back. */ receipt: string } | { ok: false; error: RunError };

/** Where a job is, for the person waiting: gathering what to work from, writing, checking, writing it again. */
export type RunStep = "read" | "write" | "check" | "again";

type Prompt = Pick<AiRequest, "system" | "user">;

export async function runForUser<T, C>(job: {
  userId: string;
  /** What it costs (lib/credits/rules). */
  action: Action;
  /** Where the result is kept, for the person's history ("course:<id>"). */
  ref?: string;
  /** The same job asked for again: what was paid once is not paid twice. Left out: every call is a new job. */
  key?: string;
  /** The job was paid for before: may it run once more? (It still costs the site.) */
  again?: () => Promise<boolean>;
  /** What they said about the price (Disha). Left out: they pressed a tool's button, which shows it ("x-pay"). */
  consent?: Consent;
  photo?: ArrayBuffer;
  /** Built only when the call will really be made (retrieval and the like happen here). */
  request: (by: { /** Their own AI answers. */ own: boolean }) => Prompt | Promise<Prompt>;
  contract: Contract<T, C>;
  /** What the checks compare the answer with; read after `request`. */
  context: () => C;
  /** null = the answer can't be used ("invalid"): not charged. */
  parse: (text: string) => T | null;
  /** A test from the admin (nobody's account): no credits, no exam lock. */
  trial?: boolean;
  /** They asked for their own AI, this time. Left out: read from the request ("x-own-ai"). */
  own?: boolean;
  onStep?: (step: RunStep) => void;
  /** The person stopped waiting: nothing more is asked of the AI and nothing is charged. */
  stopped?: AbortSignal;
  /** Keep the result; if this throws, the credits are given back. */
  save?: (value: T) => Promise<void>;
}): Promise<RunResult<T>> {
  const inExam = !job.trial && (await inLiveExam(job.userId));
  const sent = job.trial || (job.own !== undefined && job.consent) ? { own: false } : await fromTool();
  const want = !job.trial && !inExam && (job.own ?? sent.own);
  const mine = job.trial || inExam ? { ready: false, auto: false, first: false } : await ownFor(job.userId, job.contract.budget);
  const ownFirst = want || mine.first;
  // They asked for theirs: never quietly ours, at a price, instead.
  if (want && !mine.ready) return { ok: false, error: "own_key" };
  const platform = configuredProviders().length > 0 && (!job.photo || fileReaderConfigured());
  if (!platform && !inExam && !(mine.ready && (ownFirst || mine.auto))) return { ok: false, error: job.photo && configuredProviders().length > 0 ? "photo" : "unavailable" };
  const receipt = `run:${job.key ?? crypto.randomUUID()}`;
  const use = job.trial ? { ok: true as const, charge: null } : inExam || (mine.ready && ownFirst) ? null : await takeCredits(job.userId, { action: job.action, key: receipt, ref: job.ref, consent: job.consent ?? sent.consent });
  // Never on to their own AI from here: that is for credits that ran out, not for a price nobody agreed to.
  if (use && !use.ok && use.ask) return { ok: false, error: "price" };
  const payer = whoPays({ inExam, quotaLeft: !!use?.ok, ownReady: mine.ready && (ownFirst || mine.auto), ownFirst });
  if (payer === "exam") return { ok: false, error: "exam" };
  const theirs = payer === "user";
  if (!theirs && !use?.ok) return { ok: false, error: use?.limit ? "limit" : "quota" };
  const repeat = !!use?.ok && "repeat" in use && use.repeat;
  if (repeat && job.again && !(await job.again())) return { ok: false, error: "quota" };
  const charge = use?.ok ? use.charge : null;

  let done = false;
  try {
    const { contract } = job;
    job.onStep?.("read");
    const prompt = await job.request({ own: theirs });
    if (job.stopped?.aborted) return { ok: false, error: "unavailable" };
    const ctx = job.context();
    const checked = (await setting("ai.checks")) > 0;
    const req: AiRequest = { ...prompt, temperature: contract.temperature, maxOutputTokens: contract.maxOutputTokens(ctx), feature: contract.budget, ...(job.trial ? {} : { who: { userId: job.userId } }), ...(checked ? { schema: contract.schema } : {}) };
    const ask = async (r: AiRequest) => {
      const got = await (theirs ? completeOwn(job.userId, r, job.photo && { data: job.photo, mime: "image/jpeg" }) : job.photo ? completeJsonWithFile(r, { data: job.photo, mime: "image/jpeg" }) : completeJson(r));
      return { ...got, text: mendTex(got.text) };
    };
    let r: AiResponse;
    let value: T | null;
    try {
      job.onStep?.("write");
      r = await ask(req);
      if (job.stopped?.aborted) return { ok: false, error: "unavailable" };
      job.onStep?.("check");
      value = job.parse(r.text);
      if (checked) {
        const read = (text: string, parsed: T | null) => {
          const v = parsed !== null && contract.tidy ? contract.tidy(parsed, ctx) : parsed;
          return { value: v, problems: problemsOf(contract, v, ctx, text) };
        };
        const usable = (p: Problem[]) => p.every((x) => x.minor);
        const first = read(r.text, value);
        value = first.value;
        if (first.problems.length) {
          report(contract.id, r.model, first.problems, 1);
          if (first.problems.some((p) => p.stop)) return { ok: false, error: "invalid" };
          const kept = usable(first.problems);
          let again: AiResponse | null = null;
          job.onStep?.("again");
          try {
            again = await ask({ ...req, user: req.user + repairNote(r.text, first.problems) });
          } catch (err) {
            if (!kept) throw err;
          }
          const second = again && read(again.text, job.parse(again.text));
          if (second?.problems.length) report(contract.id, again!.model, second.problems, 2);
          if (again && second && usable(second.problems)) {
            r = again;
            value = second.value;
          } else if (!kept) return { ok: false, error: "rejected" };
        }
      }
    } catch (err) {
      if (err instanceof OwnAiError) return { ok: false, error: `own_${err.code}` };
      if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
      console.warn(`[${job.action}]`, err instanceof Error ? err.message : err);
      return { ok: false, error: "unavailable" };
    }
    if (job.stopped?.aborted) return { ok: false, error: "unavailable" };
    if (value === null) return { ok: false, error: "invalid" };
    await job.save?.(value);
    done = true;
    // If this fails the upkeep job gives the credits back; the person still has the answer.
    if (charge && !repeat) await keepCharge(charge).catch((err) => console.error(`[${job.action}] keep`, err instanceof Error ? err.message : err));
    return { ok: true, value, remaining: charge?.remaining ?? null, cost: charge && !repeat ? charge.amount : 0, stands: use?.ok && "stands" in use ? use.stands : null, source: theirs ? "user" : "platform", provider: r.provider, model: r.model, receipt };
  } finally {
    if (!done && charge && !repeat) await refundCharge(charge).catch((err) => console.error(`[${job.action}] refund`, err instanceof Error ? err.message : err));
  }
}

/** What a tool's button sends along: "with my AI", and the price that stood beside it. Not in a request (a queue, a test): neither. */
async function fromTool(): Promise<{ own: boolean; consent?: Consent }> {
  try {
    const h = await (await import("next/headers")).headers();
    const pay = Number(h.get("x-pay") ?? NaN);
    return { own: h.get("x-own-ai") === "1", ...(Number.isInteger(pay) && pay >= 0 && { consent: { pay } }) };
  } catch {
    return { own: false };
  }
}

/** Which checks failed, never what the answer said. */
function report(id: string, model: string, problems: Problem[], attempt: number) {
  console.warn(`[ai check] ${id} ${model} try ${attempt}: ${problems.map((p) => p.code).join(", ")}`);
}
