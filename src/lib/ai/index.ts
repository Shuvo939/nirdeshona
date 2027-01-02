import "server-only";

import { bindings, env } from "@/lib/env";

import { AiError, askChat, askGemini, timeoutOf, toBase64, type Reply } from "./adapters";
import { capsFor } from "./body";
import type { JsonSchema } from "./contract";
import { laneOf, Rest, type Lane } from "./lanes";
import { MEANING_MODEL, MEANING_SIZE } from "@/lib/meaning/rules";
import type { Payer } from "./payer";
import { isTask, SAFETY_MODEL, TASKS, type Step } from "./tasks";
import { isAccountTrouble, isRetired, workersInput, workersText } from "./workers";
import { callCost, dhakaMonthStart, estimateCost, isAlwaysOn, neuronCost } from "./prices";

/*
 * AI provider layer. Features call completeJson() only; which model answers which job is in
 * lib/ai/tasks (Gemini and Cloudflare Workers AI), changed by the owner in Admin → AI tasks.
 * A model that is not configured or is resting is skipped; when one fails, or its reply fails the
 * caller's check, the next one is tried. DeepSeek and Groq stay in the code for calls that name
 * them, and answer nothing unless AI_PROVIDERS lists them.
 *
 * Never send students' personal data here — only the question, rubric and answer text.
 * Note: on Gemini's free tier Google may use the content to improve its products.
 */

export type AiRequest = {
  system: string;
  user: string;
  maxOutputTokens?: number;
  temperature?: number;
  /** The exact shape of the reply, for models that can hold to one; the prompt asks for it too. */
  schema?: JsonSchema;
  /** A fixed model instead of the provider's configured one; give the provider in `only`. */
  model?: string;
  /** What the call is for, in the ai_calls log (grading, translation, autopilot …). */
  feature?: string;
  /** A fast check of the reply: why it can't be used, or null. One that fails goes to the next model. */
  accept?: (text: string) => string | null;
  /** Whose request it is, for the cost page. Never sent to a provider. */
  who?: Who;
  /** Who goes first when a provider is short of room (lib/ai/lanes); left out: by the feature. */
  lane?: Lane;
  /** Providers already asked about this. */
  skip?: string[];
  /** false = don't write ai_calls rows (callers that must not wake the database). */
  log?: boolean;
};
export type AiAttempt = { provider: string; model: string; ok: boolean; status: number | null; error: string | null; latencyMs: number; inputTokens?: number; outputTokens?: number; /** Workers AI is billed in neurons. */ neurons?: number; /** Stopped at the length limit. */ cut?: boolean; restUntil: Date | null };
/** A member, or a visitor. */
export type Who = { userId: string } | { guest: string | true };
export type AiResponse = { provider: string; model: string; text: string; inputTokens?: number; outputTokens?: number; neurons?: number; latencyMs: number; attempts: AiAttempt[] };

export { AiError } from "./adapters";

/** A limit the owner switched on is reached: this feature's daily cap, or the month's spending (Admin → Settings → AI budget; both are off by default). */
export class AiBudgetError extends AiError {
  constructor(readonly feature: string) {
    super(`The AI budget set for ${feature} is used up`, false);
  }
}

/** The month's spending limit, when one is set: the estimate is read at most once a minute per isolate. */
let month: { at: number; usd: number } | null = null;
async function overMonth(feature: string, limit: number): Promise<boolean> {
  if (limit <= 0 || isAlwaysOn(feature)) return false;
  if (!month || Date.now() - month.at > 60_000) {
    const [{ db }, { aiCalls }, { and, eq, gte, sum }] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("drizzle-orm")]);
    const rows = await db
      .select({ model: aiCalls.model, input: sum(aiCalls.inputTokens), output: sum(aiCalls.outputTokens), neurons: sum(aiCalls.neurons) })
      .from(aiCalls)
      .where(and(eq(aiCalls.payer, "platform"), gte(aiCalls.createdAt, dhakaMonthStart())))
      .groupBy(aiCalls.model);
    month = { at: Date.now(), usd: rows.reduce((s, r) => s + (r.neurons ? neuronCost(Number(r.neurons)) : estimateCost(r.model, Number(r.input ?? 0), Number(r.output ?? 0))), 0) };
  }
  return month.usd >= limit;
}

/** Over the feature's daily cap? Counts the ai_calls rows the platform paid for (every attempt is a paid call). Never throws. */
async function overBudget(feature: string): Promise<boolean> {
  try {
    const [{ isAiBudgetFeature }, { setting }] = await Promise.all([import("@/lib/settings/defs"), import("@/lib/settings")]);
    if (await overMonth(feature, await setting("ai.monthUsd"))) return true;
    if (!isAiBudgetFeature(feature)) return false;
    const cap = await setting(`ai.${feature}`);
    if (cap <= 0) return false;
    const [{ db }, { aiCalls }, { and, count, eq, gt }] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("drizzle-orm")]);
    const [{ n }] = await db
      .select({ n: count() })
      .from(aiCalls)
      .where(and(eq(aiCalls.feature, feature), eq(aiCalls.payer, "platform"), gt(aiCalls.createdAt, new Date(Date.now() - 86_400_000))));
    return n >= cap;
  } catch (err) {
    console.warn("[ai] budget check failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

const DAY = 86_400_000;

type Provider = { name: string; configured(): boolean; model(): string; call(req: AiRequest): Promise<Reply & { neurons?: number }> };

const gemini: Provider = {
  name: "gemini",
  configured: () => !!env("GEMINI_API_KEY"),
  model: () => env("GEMINI_MODEL") ?? "gemini-flash-lite-latest",
  call(req) {
    return askGemini(env("GEMINI_API_KEY")!, req.model ?? this.model(), req);
  },
};

/** DeepSeek, Groq and other OpenAI-compatible chat APIs. */
function openAiCompatible(name: string, defaultBaseUrl: string, keyVar: string, modelVar: string, defaultModel: string): Provider {
  const baseVar = `${name.toUpperCase()}_BASE_URL`; // optional override, e.g. a proxy
  return {
    name,
    configured: () => !!env(keyVar),
    model: () => env(modelVar) ?? defaultModel,
    call(req) {
      const model = req.model ?? this.model();
      return askChat(env(baseVar) ?? defaultBaseUrl, env(keyVar)!, model, capsFor(name, model), req);
    },
  };
}

/** Chat models on Cloudflare's own Workers AI (the AI binding; production, or a dev server with Cloudflare). */
const workers: Provider = {
  name: "workers-ai",
  configured: () => !!bindings().AI,
  model: () => TASKS.support.chain[0].model!,
  async call(req) {
    const model = req.model ?? this.model();
    let out: unknown;
    try {
      out = await Promise.race([
        bindings().AI!.run(model, workersInput(model, req)),
        new Promise((_, no) => timeoutOf(req).addEventListener("abort", () => no(new AiError("took too long", true)), { once: true })),
      ]);
    } catch (err) {
      if (err instanceof AiError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      if (isRetired(null, msg)) throw new AiError(`This model was switched off: ${msg}`, true, DAY, 410);
      throw new AiError(msg, true, isAccountTrouble(msg) ? 10 * 60_000 : 30_000, /\b429\b|rate limit|capacity/i.test(msg) ? 429 : null);
    }
    const r = workersText(out);
    return { model, text: r.text, cut: r.cut, inputTokens: r.inputTokens, outputTokens: r.outputTokens, neurons: r.neurons };
  },
};

const PROVIDERS: Record<string, Provider> = {
  gemini,
  "workers-ai": workers,
  deepseek: openAiCompatible("deepseek", "https://api.deepseek.com", "DEEPSEEK_API_KEY", "DEEPSEEK_MODEL", "deepseek-chat"),
  groq: openAiCompatible("groq", "https://api.groq.com/openai/v1", "GROQ_API_KEY", "GROQ_MODEL", "openai/gpt-oss-120b"),
};

/** The provider chain in order, for /admin/usage (no keys, just whether one is set). */
export function providerChain(): { name: string; configured: boolean; model: string }[] {
  const order = (env("AI_PROVIDERS") ?? "gemini").split(",").map((s) => s.trim()).filter((n) => PROVIDERS[n] && n !== "workers-ai");
  const chain = order.map((n) => ({ name: n, configured: PROVIDERS[n].configured(), model: PROVIDERS[n].model() }));
  return [...chain, { name: "workers-ai", configured: workersAiAvailable(), model: TASKS.support.chain[0].model! }];
}

export function configuredProviders(): string[] {
  const order = (env("AI_PROVIDERS") ?? "gemini").split(",").map((s) => s.trim());
  return order.filter((n) => n !== "workers-ai" && PROVIDERS[n]?.configured());
}

/** Can any model do this job now? (Not whether it is resting.) */
export const taskReady = (task: keyof typeof TASKS): boolean => TASKS[task].allowed.some((p) => PROVIDERS[p].configured());
export const workersAiAvailable = () => workers.configured();

/*
 * A model that just hit a limit rests for a while (per Worker isolate), so later requests go
 * straight to the next one instead of paying for a failing call first. On Workers AI one model's
 * trouble never stops the others; only trouble with the account rests them all.
 * Only for the platform's own keys: a limit on a person's key must never stop anyone else.
 */
const resting = new Rest();
const restKey = (provider: string, model: string) => (provider === "workers-ai" ? `${provider}:${model}` : provider);
const restsUntil = (provider: string, model: string, lane: Lane) => Math.max(resting.of(provider, lane), resting.of(restKey(provider, model), lane));
const isResting = (provider: string, model: string, lane: Lane) => restsUntil(provider, model, lane) > Date.now();
function rest(provider: string, model: string, ms: number, error: string, lane: Lane): number {
  const until = Date.now() + ms;
  const gone = isRetired(null, error);
  const account = provider === "workers-ai" && isAccountTrouble(error) && !gone;
  // A retired model or a closed account answers nobody; a full minute only holds back this lane and those behind it.
  resting.set(account ? provider : restKey(provider, model), account || gone ? "live" : lane, until);
  return until;
}

/** The models to try for a request, in order. */
async function stepsFor(req: AiRequest, only?: string[]): Promise<{ provider: string; model: string }[]> {
  const named = (names: string[]) => names.map((provider) => ({ provider, model: null as string | null }));
  let steps: { provider: string; model: string | null }[];
  if (only) steps = named(only);
  else if (isTask(req.feature)) {
    // Calls that aren't logged must not wake the database, so not for the owner's choice either.
    const chain: Step[] = req.log === false ? TASKS[req.feature].chain : await (await import("./task-store")).taskChain(req.feature);
    // Extra providers the site is set to use come after the job's own.
    steps = [...chain, ...named(configuredProviders().filter((n) => !chain.some((c) => c.provider === n) && !(n in { gemini: 1 })))];
  } else steps = named(configuredProviders());
  return steps.filter((s) => PROVIDERS[s.provider]?.configured() && !req.skip?.includes(s.provider)).map((s) => ({ provider: s.provider, model: req.model ?? s.model ?? PROVIDERS[s.provider].model() }));
}

/** The request held to its job's ceilings. */
export function within(req: AiRequest): AiRequest {
  if (!isTask(req.feature)) return req;
  const t = TASKS[req.feature];
  if (req.system.length + req.user.length > t.maxInputChars) throw new AiError(`Too long for ${req.feature}: ${req.system.length + req.user.length} characters`, false);
  return { ...req, maxOutputTokens: Math.min(req.maxOutputTokens ?? 1024, t.maxOutputTokens) };
}

/** Ask for a JSON answer; tries the job's models in order until one gives a usable reply. */
export async function completeJson(asked: AiRequest, only?: string[]): Promise<AiResponse> {
  const req = within(asked);
  if (req.feature && req.log !== false && (await overBudget(req.feature))) throw new AiBudgetError(req.feature);
  const all = await stepsFor(req, only);
  if (all.length === 0) throw new AiError("No AI provider configured (set GEMINI_API_KEY)", false);
  const lane = req.lane ?? laneOf(req.feature);
  const steps = all.filter((s) => !isResting(s.provider, s.model, lane));
  if (steps.length === 0) throw new AiError(`Every model for this is resting after a limit (${all.map((s) => s.model).join(", ")})`, true, Math.min(...all.map((s) => restsUntil(s.provider, s.model, lane))) - Date.now());
  let last: unknown;
  const attempts: AiAttempt[] = [];
  try {
    // A model whose answer was cut off is asked once more with twice the room, before the next one.
    const turns = steps.flatMap((s) => [{ ...s, room: 1 }, { ...s, room: 2 }]);
    let cutOff = false;
    for (const { provider, model, room } of turns) {
      if (room === 2 && !cutOff) continue;
      cutOff = false;
      const started = Date.now();
      try {
        const { cut, ...r } = await PROVIDERS[provider].call({ ...req, model, maxOutputTokens: (req.maxOutputTokens ?? 1024) * room });
        const latencyMs = Date.now() - started;
        cutOff = !!cut;
        const bad = cut ? (r.text ? "cut off at the length limit" : "only thinking, cut off at the length limit") : !r.text ? "empty answer" : (req.accept?.(r.text) ?? null);
        attempts.push({ provider, model: r.model || model, ok: !bad, status: null, error: bad && `Failed the check: ${bad}`.slice(0, 300), latencyMs, inputTokens: r.inputTokens, outputTokens: r.outputTokens, neurons: r.neurons, cut: cutOff, restUntil: null });
        if (!bad) return { ...r, provider, latencyMs, attempts };
        last = new AiError(`${provider}: ${bad}`, true);
      } catch (err) {
        last = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[ai] ${model} failed: ${msg}`);
        const until = err instanceof AiError && err.cooldownMs > 0 ? rest(provider, model, err.cooldownMs, msg, lane) : null;
        attempts.push({ provider, model, ok: false, status: err instanceof AiError ? err.status : null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: until ? new Date(until) : null });
        // Bad key or bad request: still try the next one.
      }
    }
    throw last instanceof Error ? last : new AiError(String(last), true);
  } finally {
    if (req.log !== false) await logAiCalls(req.feature ?? "other", attempts, { who: req.who });
  }
}

/** Write the attempts to ai_calls (never throws: logging must not break grading or translation). */
export async function logAiCalls(feature: string, attempts: AiAttempt[], { payer = "platform", who }: { payer?: Payer; who?: Who } = {}): Promise<void> {
  if (!attempts.length) return;
  try {
    const [{ db }, { aiCalls }] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema")]);
    const fellBack = attempts.length > 1;
    await db.insert(aiCalls).values(
      attempts.map((a) => ({
        feature,
        payer,
        provider: a.provider,
        model: a.model,
        ok: a.ok,
        status: a.status,
        error: a.error,
        latencyMs: a.latencyMs,
        inputTokens: a.inputTokens ?? null,
        outputTokens: a.outputTokens ?? null,
        neurons: a.neurons ?? null,
        costUsd: payer === "platform" && (a.neurons || a.inputTokens || a.outputTokens) ? callCost(a) : null,
        userId: who && "userId" in who ? who.userId : null,
        guest: !!who && "guest" in who,
        cut: !!a.cut,
        fallback: fellBack,
        restUntil: a.restUntil,
      })),
    );
    // Looked at after the reply has gone out; it needs the database, which is awake now.
    if (payer === "platform") {
      const work = (await import("./alerts")).maybeCheckAlerts();
      await import("@opennextjs/cloudflare").then(({ getCloudflareContext }) => getCloudflareContext().ctx.waitUntil(work)).catch(() => {});
    }
  } catch (err) {
    console.warn("[ai] log failed:", err instanceof Error ? err.message : err);
  }
}

/* ---------------------------------------------------------------- reading files (past papers) */

/** Inline files Gemini accepts in one request (the request body must stay under ~20 MB after base64). */
export const FILE_MAX_BYTES = 14 * 1024 * 1024;
export const fileReaderConfigured = () => PROVIDERS.gemini.configured();

/**
 * Ask for a JSON answer about a PDF or an image (vision). Only Gemini reads PDFs, so this does not fall back
 * to other providers. Logged and budgeted like completeJson. The file must hold no personal data.
 */
export async function completeJsonWithFile(req: AiRequest, file: { data: ArrayBuffer; mime: string }): Promise<AiResponse> {
  if (req.feature && req.log !== false && (await overBudget(req.feature))) throw new AiBudgetError(req.feature);
  if (!fileReaderConfigured()) throw new AiError("Reading files needs GEMINI_API_KEY", false);
  if (file.data.byteLength > FILE_MAX_BYTES) throw new AiError("The file is too large to read in one request", false);
  const model = (await stepsFor(req).catch(() => [])).find((s) => s.provider === "gemini")?.model ?? PROVIDERS.gemini.model();
  const attempts: AiAttempt[] = [];
  let started = Date.now();
  try {
    for (let room = 1; ; room++) {
      started = Date.now();
      const { text, cut, inputTokens, outputTokens } = await askGemini(env("GEMINI_API_KEY")!, model, { ...req, maxOutputTokens: (req.maxOutputTokens ?? 8192) * room }, file);
      const latencyMs = Date.now() - started;
      attempts.push({ provider: "gemini", model, ok: !cut, status: null, error: cut ? "Failed the check: cut off at the length limit" : null, latencyMs, inputTokens, outputTokens, cut, restUntil: null });
      if (!cut) return { provider: "gemini", model, text, inputTokens, outputTokens, latencyMs, attempts };
      if (room === 2) throw new AiError("The answer was cut off at the length limit", true);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!attempts.at(-1)?.cut || attempts.length < 2) attempts.push({ provider: "gemini", model, ok: false, status: err instanceof AiError ? err.status : null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: null });
    throw err instanceof AiError ? err : new AiError(msg, true);
  } finally {
    if (req.log !== false) await logAiCalls(req.feature ?? "other", attempts, { who: req.who });
  }
}

/* ---------------------------------------------------------------- what a text means (lib/meaning) */

/** Texts as numbers, on Cloudflare's own Workers AI. Null = no answer in time: the caller goes on without. */
export async function embed(texts: string[], timeoutMs: number): Promise<number[][] | null> {
  const ai = bindings().AI;
  if (!ai || !texts.length || isResting("workers-ai", MEANING_MODEL, "front")) return null;
  const started = Date.now();
  const log = (a: Partial<AiAttempt>) => logAiCalls("meaning", [{ provider: "workers-ai", model: MEANING_MODEL, ok: false, status: null, error: null, latencyMs: Date.now() - started, restUntil: null, ...a }]);
  try {
    const out = (await Promise.race([ai.run(MEANING_MODEL, { text: texts }), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), timeoutMs))])) as { data?: number[][]; usage?: { prompt_tokens?: number } } | null;
    const data = out?.data;
    const ok = Array.isArray(data) && data.length === texts.length && data.every((v) => v.length === MEANING_SIZE);
    // Roughly four characters a token when it doesn't say.
    await log({ ok, error: ok ? null : "unreadable answer", inputTokens: out?.usage?.prompt_tokens ?? Math.ceil(texts.join("").length / 4), outputTokens: 0 });
    return ok ? data : null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const until = msg === "timeout" ? null : rest("workers-ai", MEANING_MODEL, isRetired(null, msg) ? DAY : isAccountTrouble(msg) ? 10 * 60_000 : 2 * 60_000, msg, "front");
    await log({ error: msg.slice(0, 300), restUntil: until ? new Date(until) : null });
    return null;
  }
}

/* ---------------------------------------------------------------- speech to text (api/voice) */

const EAR = "@cf/openai/whisper-large-v3-turbo";
const EAR_NEURONS = 46.63; // per minute of sound (Workers AI pricing, 2 Jan 2027)

/** What was said in a short WAV, on Cloudflare's own Workers AI. Neither the sound nor the words are kept or logged. Null = no answer. */
export async function hear(wav: ArrayBuffer, seconds: number, lang: "bn" | "en", who: Who): Promise<string | null> {
  const ai = bindings().AI;
  if (!ai || isResting("workers-ai", EAR, "front") || (await overBudget("voice"))) return null;
  const started = Date.now();
  const log = (a: Partial<AiAttempt>) => logAiCalls("voice", [{ provider: "workers-ai", model: EAR, ok: false, status: null, error: null, latencyMs: Date.now() - started, restUntil: null, neurons: Math.ceil((seconds / 60) * EAR_NEURONS), ...a }], { who });
  try {
    const out = (await Promise.race([ai.run(EAR, { audio: Buffer.from(wav).toString("base64"), language: lang, vad_filter: true }), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 20_000))])) as { text?: unknown } | null;
    const text = typeof out?.text === "string" ? out.text.replace(/\s+/g, " ").trim().slice(0, 2000) : null;
    await log({ ok: text !== null, error: text === null ? "unreadable answer" : null });
    return text;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const until = msg === "timeout" ? null : rest("workers-ai", EAR, isRetired(null, msg) ? DAY : isAccountTrouble(msg) ? 10 * 60_000 : 60_000, msg, "front");
    await log({ error: msg.slice(0, 300), neurons: undefined, restUntil: until ? new Date(until) : null });
    return null;
  }
}

/* ---------------------------------------------------------------- content safety (lib/moderation) */

export type SafetyVerdict = { severity: 0 | 1 | 2 | 3; categories: string[] };

function parseJsonObject(out: unknown): Record<string, unknown> | null {
  const r = (out as { response?: unknown })?.response ?? out;
  if (r && typeof r === "object") return r as Record<string, unknown>;
  const m = String(r ?? "").match(/\{[\s\S]*\}/);
  try {
    return m ? (JSON.parse(m[0]) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function runSafety(job: "moderation_text" | "moderation_image", input: Record<string, unknown>, trying?: string): Promise<Record<string, unknown> | null> {
  const ai = bindings().AI;
  if (!ai) return null;
  const feature = trying ? "ai-test" : job;
  const model = trying ?? (await stepsFor({ system: "", user: "", feature: job }).catch(() => []))[0]?.model ?? SAFETY_MODEL;
  if (!trying && isResting("workers-ai", model, "front")) return null;
  const started = Date.now();
  try {
    const out = await Promise.race([ai.run(model, input), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), TASKS[job].timeoutMs))]);
    const parsed = parseJsonObject(out);
    const usage = (out as { usage?: { prompt_tokens?: number; completion_tokens?: number; neurons?: number } })?.usage;
    await logAiCalls(feature, [
      { provider: "workers-ai", model, ok: !!parsed, status: null, error: parsed ? null : "unreadable answer", latencyMs: Date.now() - started, inputTokens: usage?.prompt_tokens, outputTokens: usage?.completion_tokens, neurons: usage?.neurons, restUntil: null },
    ]);
    return parsed;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = isRetired(null, msg) ? 410 : null;
    const until = msg === "timeout" ? null : rest("workers-ai", model, status === 410 ? DAY : isAccountTrouble(msg) ? 10 * 60_000 : 2 * 60_000, msg, "front");
    await logAiCalls(feature, [{ provider: "workers-ai", model, ok: false, status, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: until ? new Date(until) : null }]);
    return null;
  }
}

const SAFETY_CATS = ["abuse", "sexual", "hate", "threat", "selfharm", "drugs", "scam", "spam"];

/**
 * Second opinion on borderline public writing (Bangla, Banglish or English), on Cloudflare's own
 * Workers AI. The caller removes phone numbers and e-mails first. null = no answer (rules decide).
 */
export async function aiTextSafety(text: string, trying?: string): Promise<SafetyVerdict | null> {
  const system =
    "You moderate a Bangladeshi education community. People write in Bangla, Banglish (Bangla in Latin letters) and English; many are students. " +
    'Classify the user text. Reply with JSON only: {"severity":0|1|2|3,"categories":[...]}. Categories: ' +
    SAFETY_CATS.join(", ") +
    ". Severity 3 = extreme (strong profanity, explicit sexual content, slurs, real threats); 2 = harmful (insults, drug dealing, scams, harassment); " +
    "1 = mildly rude; 0 = fine. Educational, medical, legal or news discussion of these topics is fine (0). Disagreement and criticism are fine (0).";
  const r = await runSafety("moderation_text", {
    messages: [
      { role: "system", content: system },
      { role: "user", content: text.slice(0, 4000) },
    ],
    max_tokens: 60,
    temperature: 0,
  }, trying);
  if (!r) return null;
  const severity = Math.max(0, Math.min(3, Math.round(Number(r.severity) || 0))) as SafetyVerdict["severity"];
  const categories = (Array.isArray(r.categories) ? r.categories : []).map(String).filter((c) => SAFETY_CATS.includes(c));
  return { severity, categories };
}

/** Image check for member uploads: "block" (nudity, sexual, gore, hate symbols), "review" (borderline) or "ok". null = no answer. */
export async function aiImageSafety(bytes: ArrayBuffer, mime: string, trying?: string): Promise<{ verdict: "ok" | "review" | "block"; categories: string[] } | null> {
  const prompt =
    "You check images uploaded to an education website used by students in Bangladesh. " +
    'Reply with JSON only: {"verdict":"ok"|"review"|"block","categories":[...]} using categories sexual, violence, hate, drugs. ' +
    '"block": nudity, sexual content, graphic gore, hateful symbols, drug use. "review": suggestive, revealing or violent but not graphic. "ok": everything else (people, text, diagrams, nature, objects).';
  const r = await runSafety("moderation_image", {
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: `data:${mime};base64,${toBase64(bytes)}` } },
        ],
      },
    ],
    max_tokens: 60,
    temperature: 0,
  }, trying);
  if (!r) return null;
  const v = String(r.verdict);
  const verdict = v === "block" || v === "review" ? v : "ok";
  return { verdict, categories: (Array.isArray(r.categories) ? r.categories : []).map(String).slice(0, 4) };
}
