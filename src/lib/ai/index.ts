import "server-only";

import { bindings, env } from "@/lib/env";

import { capsFor, chatBody, geminiConfig } from "./body";
import type { JsonSchema } from "./contract";
import { rateLimitCooldown } from "./limits";
import type { Payer } from "./payer";
import { dhakaMonthStart, estimateCost, isAlwaysOn } from "./prices";

/*
 * AI provider layer. Grading code calls completeJson() only; which provider answers is
 * configuration (AI_PROVIDERS, default "gemini,deepseek,groq"). A provider that is not
 * configured is skipped; on rate limits (429) or server errors the next one is tried.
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
  /** false = don't write ai_calls rows (callers that must not wake the database). */
  log?: boolean;
};
export type AiAttempt = { provider: string; model: string; ok: boolean; status: number | null; error: string | null; latencyMs: number; inputTokens?: number; outputTokens?: number; restUntil: Date | null };
export type AiResponse = { provider: string; model: string; text: string; inputTokens?: number; outputTokens?: number; latencyMs: number; attempts: AiAttempt[] };

export class AiError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    /** How long to leave this provider alone (quota or rate limit), in ms. */
    readonly cooldownMs = 0,
    readonly status: number | null = null,
  ) {
    super(message);
  }
}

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
      .select({ model: aiCalls.model, input: sum(aiCalls.inputTokens), output: sum(aiCalls.outputTokens) })
      .from(aiCalls)
      .where(and(eq(aiCalls.payer, "platform"), gte(aiCalls.createdAt, dhakaMonthStart())))
      .groupBy(aiCalls.model);
    month = { at: Date.now(), usd: rows.reduce((s, r) => s + estimateCost(r.model, Number(r.input ?? 0), Number(r.output ?? 0)), 0) };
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

type Provider = { name: string; configured(): boolean; model(): string; call(req: AiRequest): Promise<Omit<AiResponse, "provider" | "latencyMs" | "attempts">> };

function classify(status: number, body: string, retryAfter?: string | null): AiError {
  const cooldown = status === 429 ? rateLimitCooldown(body, retryAfter) : status >= 500 ? 15_000 : 0;
  return new AiError(`HTTP ${status}: ${body.slice(0, 300)}`, status === 429 || status >= 500, cooldown, status);
}

/** Send with the schema; a model that refuses it (400) gets the same request without. */
async function send(url: string, headers: Record<string, string>, req: AiRequest, body: (req: AiRequest) => unknown): Promise<string> {
  const post = (r: AiRequest) => fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body(r)) });
  let res = await post(req);
  let text = await res.text();
  if (res.status === 400 && req.schema) {
    console.warn("[ai] schema refused, asking without it:", text.slice(0, 200));
    res = await post({ ...req, schema: undefined });
    text = await res.text();
  }
  if (!res.ok) throw classify(res.status, text, res.headers.get("retry-after"));
  return text;
}

type GeminiUsage = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
/** Thinking is billed as output. */
const geminiOutput = (u?: GeminiUsage) => (u?.candidatesTokenCount === undefined && u?.thoughtsTokenCount === undefined ? undefined : (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0));

const geminiUrl = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const gemini: Provider = {
  name: "gemini",
  configured: () => !!env("GEMINI_API_KEY"),
  model: () => env("GEMINI_MODEL") ?? "gemini-flash-lite-latest",
  async call(req) {
    const model = req.model ?? this.model();
    const body = await send(geminiUrl(model), { "x-goog-api-key": env("GEMINI_API_KEY")! }, req, (r) => ({
      systemInstruction: { parts: [{ text: r.system }] },
      contents: [{ role: "user", parts: [{ text: r.user }] }],
      generationConfig: geminiConfig(r),
    }));
    const data = JSON.parse(body) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      usageMetadata?: GeminiUsage;
      modelVersion?: string;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    // The model that really answered: an alias ("…-latest") names it here.
    return { model: data.modelVersion || model, text, inputTokens: data.usageMetadata?.promptTokenCount, outputTokens: geminiOutput(data.usageMetadata) };
  },
};

/** DeepSeek, Groq and other OpenAI-compatible chat APIs. */
function openAiCompatible(name: string, defaultBaseUrl: string, keyVar: string, modelVar: string, defaultModel: string): Provider {
  const baseVar = `${name.toUpperCase()}_BASE_URL`; // optional override, e.g. a proxy
  return {
    name,
    configured: () => !!env(keyVar),
    model: () => env(modelVar) ?? defaultModel,
    async call(req) {
      const model = req.model ?? this.model();
      const body = await send(`${env(baseVar) ?? defaultBaseUrl}/chat/completions`, { authorization: `Bearer ${env(keyVar)}` }, req, (r) => chatBody(r, model, capsFor(name, model)));
      const data = JSON.parse(body) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      return { model, text: data.choices?.[0]?.message?.content ?? "", inputTokens: data.usage?.prompt_tokens, outputTokens: data.usage?.completion_tokens };
    },
  };
}

const PROVIDERS: Record<string, Provider> = {
  gemini,
  deepseek: openAiCompatible("deepseek", "https://api.deepseek.com", "DEEPSEEK_API_KEY", "DEEPSEEK_MODEL", "deepseek-chat"),
  groq: openAiCompatible("groq", "https://api.groq.com/openai/v1", "GROQ_API_KEY", "GROQ_MODEL", "openai/gpt-oss-120b"),
};

/** The provider chain in order, for /admin/usage (no keys, just whether one is set). */
export function providerChain(): { name: string; configured: boolean; model: string }[] {
  const order = (env("AI_PROVIDERS") ?? "gemini,deepseek,groq").split(",").map((s) => s.trim()).filter((n) => PROVIDERS[n]);
  const chain = order.map((n) => ({ name: n, configured: PROVIDERS[n].configured(), model: PROVIDERS[n].model() }));
  return [...chain, { name: "workers-ai", configured: workersAiAvailable(), model: M2M }];
}

export function configuredProviders(): string[] {
  const order = (env("AI_PROVIDERS") ?? "gemini,deepseek,groq").split(",").map((s) => s.trim());
  return order.filter((n) => PROVIDERS[n]?.configured());
}

/*
 * Providers that just hit a quota or rate limit rest for a while (per Worker isolate), so later
 * requests go straight to the next provider instead of paying for a failing call first.
 * Only for the platform's own keys: a limit on a person's key must never stop anyone else.
 */
const resting = new Map<string, number>();
const isResting = (name: string) => (resting.get(name) ?? 0) > Date.now();

/** Ask for a JSON answer; tries providers in order until one succeeds. */
export async function completeJson(req: AiRequest, only?: string[]): Promise<AiResponse> {
  if (req.feature && req.log !== false && (await overBudget(req.feature))) throw new AiBudgetError(req.feature);
  const configured = (only ?? configuredProviders()).filter((n) => PROVIDERS[n]?.configured());
  if (configured.length === 0) throw new AiError("No AI provider configured (set GEMINI_API_KEY, DEEPSEEK_API_KEY or GROQ_API_KEY)", false);
  const names = configured.filter((n) => !isResting(n));
  if (names.length === 0) throw new AiError(`All AI providers are resting after rate limits (${configured.join(", ")})`, true);
  let last: unknown;
  const attempts: AiAttempt[] = [];
  try {
    for (const name of names) {
      const started = Date.now();
      const model = req.model ?? PROVIDERS[name].model();
      try {
        const r = await PROVIDERS[name].call(req);
        const latencyMs = Date.now() - started;
        attempts.push({ provider: name, model: r.model || model, ok: true, status: null, error: null, latencyMs, inputTokens: r.inputTokens, outputTokens: r.outputTokens, restUntil: null });
        return { ...r, provider: name, latencyMs, attempts };
      } catch (err) {
        last = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[ai] ${name} failed: ${msg}`);
        const rest = err instanceof AiError && err.cooldownMs > 0 ? Date.now() + err.cooldownMs : null;
        if (rest) resting.set(name, rest);
        attempts.push({ provider: name, model, ok: false, status: err instanceof AiError ? err.status : null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: rest ? new Date(rest) : null });
        // Bad key or bad request — still try the next provider.
      }
    }
    throw last instanceof Error ? last : new AiError(String(last), true);
  } finally {
    if (req.log !== false) await logAiCalls(req.feature ?? "other", attempts);
  }
}

/** Write the attempts to ai_calls (never throws: logging must not break grading or translation). */
export async function logAiCalls(feature: string, attempts: AiAttempt[], payer: Payer = "platform"): Promise<void> {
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
        fallback: fellBack,
        restUntil: a.restUntil,
      })),
    );
  } catch (err) {
    console.warn("[ai] log failed:", err instanceof Error ? err.message : err);
  }
}

/* ---------------------------------------------------------------- reading files (past papers) */

/** Inline files Gemini accepts in one request (the request body must stay under ~20 MB after base64). */
export const FILE_MAX_BYTES = 14 * 1024 * 1024;
export const fileReaderConfigured = () => PROVIDERS.gemini.configured();

function toBase64(bytes: ArrayBuffer): string {
  const u8 = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * Ask for a JSON answer about a PDF or an image (vision). Only Gemini reads PDFs, so this does not fall back
 * to other providers. Logged and budgeted like completeJson. The file must hold no personal data.
 */
export async function completeJsonWithFile(req: AiRequest, file: { data: ArrayBuffer; mime: string }): Promise<AiResponse> {
  if (req.feature && req.log !== false && (await overBudget(req.feature))) throw new AiBudgetError(req.feature);
  if (!fileReaderConfigured()) throw new AiError("Reading files needs GEMINI_API_KEY", false);
  if (file.data.byteLength > FILE_MAX_BYTES) throw new AiError("The file is too large to read in one request", false);
  const model = PROVIDERS.gemini.model();
  const started = Date.now();
  const attempts: AiAttempt[] = [];
  try {
    const body = await send(geminiUrl(model), { "x-goog-api-key": env("GEMINI_API_KEY")! }, req, (r) => ({
      systemInstruction: { parts: [{ text: r.system }] },
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: file.mime, data: toBase64(file.data) } }, { text: r.user }] }],
      generationConfig: geminiConfig(r, 8192),
    }));
    const data = JSON.parse(body) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; usageMetadata?: GeminiUsage };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    const latencyMs = Date.now() - started;
    const inputTokens = data.usageMetadata?.promptTokenCount;
    const outputTokens = geminiOutput(data.usageMetadata);
    attempts.push({ provider: "gemini", model, ok: true, status: null, error: null, latencyMs, inputTokens, outputTokens, restUntil: null });
    return { provider: "gemini", model, text, inputTokens, outputTokens, latencyMs, attempts };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    attempts.push({ provider: "gemini", model, ok: false, status: err instanceof AiError ? err.status : null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: null });
    throw err instanceof AiError ? err : new AiError(msg, true);
  } finally {
    if (req.log !== false) await logAiCalls(req.feature ?? "other", attempts);
  }
}

/* ---------------------------------------------------------------- translation backup */

const M2M = "@cf/meta/m2m100-1.2b";

/** Cloudflare Workers AI is bound (production Worker); free daily allowance, then it stops. */
export const workersAiAvailable = () => !!bindings().AI;

/**
 * Plain machine translation through Workers AI (Meta m2m100). Used when no chat model is
 * configured or they are out of quota. Throws when the binding is missing or the call fails.
 */
export async function workersTranslate(text: string, from: "bn" | "en", to: "bn" | "en", feature = "translation"): Promise<{ provider: string; model: string; text: string }> {
  const ai = bindings().AI;
  if (!ai) throw new AiError("Workers AI binding missing", false);
  if (isResting("workers-ai")) throw new AiError("Workers AI is resting after a failure", true);
  const started = Date.now();
  let out: { translated_text?: string };
  try {
    out = (await ai.run(M2M, { text, source_lang: from, target_lang: to })) as { translated_text?: string };
  } catch (err) {
    // Out of the daily free allowance (or down): leave it alone for a while.
    const msg = err instanceof Error ? err.message : String(err);
    const rest = Date.now() + (/neuron|allocation|quota|limit/i.test(msg) ? 60 * 60_000 : 5 * 60_000);
    resting.set("workers-ai", rest);
    await logAiCalls(feature, [{ provider: "workers-ai", model: M2M, ok: false, status: null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: new Date(rest) }]);
    throw new AiError(`Workers AI: ${msg}`, true);
  }
  const t = out?.translated_text?.trim();
  await logAiCalls(feature, [{ provider: "workers-ai", model: M2M, ok: !!t, status: null, error: t ? null : "empty translation", latencyMs: Date.now() - started, restUntil: null }]);
  if (!t) throw new AiError("Workers AI returned no translation", true);
  return { provider: "workers-ai", model: M2M, text: t };
}

/* ---------------------------------------------------------------- content safety (lib/moderation) */

const SAFETY_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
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

async function runSafety(feature: string, input: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const ai = bindings().AI;
  if (!ai || isResting("workers-ai")) return null;
  const started = Date.now();
  try {
    const out = await Promise.race([ai.run(SAFETY_MODEL, input), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000))]);
    const parsed = parseJsonObject(out);
    const usage = (out as { usage?: { prompt_tokens?: number; completion_tokens?: number } })?.usage;
    await logAiCalls(feature, [
      { provider: "workers-ai", model: SAFETY_MODEL, ok: !!parsed, status: null, error: parsed ? null : "unreadable answer", latencyMs: Date.now() - started, inputTokens: usage?.prompt_tokens, outputTokens: usage?.completion_tokens, restUntil: null },
    ]);
    return parsed;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const rest = Date.now() + (/neuron|allocation|quota|limit/i.test(msg) ? 60 * 60_000 : 2 * 60_000);
    if (msg !== "timeout") resting.set("workers-ai", rest);
    await logAiCalls(feature, [{ provider: "workers-ai", model: SAFETY_MODEL, ok: false, status: null, error: msg.slice(0, 300), latencyMs: Date.now() - started, restUntil: new Date(rest) }]);
    return null;
  }
}

const SAFETY_CATS = ["abuse", "sexual", "hate", "threat", "selfharm", "drugs", "scam", "spam"];

/**
 * Second opinion on borderline public writing (Bangla, Banglish or English), on Cloudflare's own
 * Workers AI. The caller removes phone numbers and e-mails first. null = no answer (rules decide).
 */
export async function aiTextSafety(text: string): Promise<SafetyVerdict | null> {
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
  });
  if (!r) return null;
  const severity = Math.max(0, Math.min(3, Math.round(Number(r.severity) || 0))) as SafetyVerdict["severity"];
  const categories = (Array.isArray(r.categories) ? r.categories : []).map(String).filter((c) => SAFETY_CATS.includes(c));
  return { severity, categories };
}

/** Image check for member uploads: "block" (nudity, sexual, gore, hate symbols), "review" (borderline) or "ok". null = no answer. */
export async function aiImageSafety(bytes: ArrayBuffer, mime: string): Promise<{ verdict: "ok" | "review" | "block"; categories: string[] } | null> {
  const u8 = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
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
          { type: "image_url", image_url: { url: `data:${mime};base64,${btoa(bin)}` } },
        ],
      },
    ],
    max_tokens: 60,
    temperature: 0,
  });
  if (!r) return null;
  const v = String(r.verdict);
  const verdict = v === "block" || v === "review" ? v : "ok";
  return { verdict, categories: (Array.isArray(r.categories) ? r.categories : []).map(String).slice(0, 4) };
}
