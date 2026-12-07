import "server-only";

import { bindings, env } from "@/lib/env";

import { rateLimitCooldown } from "./limits";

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

type Provider = { name: string; configured(): boolean; model(): string; call(req: AiRequest): Promise<Omit<AiResponse, "provider" | "latencyMs" | "attempts">> };

function classify(status: number, body: string, retryAfter?: string | null): AiError {
  const cooldown = status === 429 ? rateLimitCooldown(body, retryAfter) : status >= 500 ? 15_000 : 0;
  return new AiError(`HTTP ${status}: ${body.slice(0, 300)}`, status === 429 || status >= 500, cooldown, status);
}

const gemini: Provider = {
  name: "gemini",
  configured: () => !!env("GEMINI_API_KEY"),
  model: () => env("GEMINI_MODEL") ?? "gemini-flash-lite-latest",
  async call(req) {
    const model = this.model();
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY")! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.user }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: req.temperature ?? 0,
          maxOutputTokens: req.maxOutputTokens ?? 1024,
        },
      }),
    });
    const body = await res.text();
    if (!res.ok) throw classify(res.status, body, res.headers.get("retry-after"));
    const data = JSON.parse(body) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return { model, text, inputTokens: data.usageMetadata?.promptTokenCount, outputTokens: data.usageMetadata?.candidatesTokenCount };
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
      const model = this.model();
      const res = await fetch(`${env(baseVar) ?? defaultBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env(keyVar)}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
          response_format: { type: "json_object" },
          temperature: req.temperature ?? 0,
          max_tokens: req.maxOutputTokens ?? 1024,
        }),
      });
      const body = await res.text();
      if (!res.ok) throw classify(res.status, body, res.headers.get("retry-after"));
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
 */
const resting = new Map<string, number>();
const isResting = (name: string) => (resting.get(name) ?? 0) > Date.now();

/** Ask for a JSON answer; tries providers in order until one succeeds. */
export async function completeJson(req: AiRequest, only?: string[]): Promise<AiResponse> {
  const configured = (only ?? configuredProviders()).filter((n) => PROVIDERS[n]?.configured());
  if (configured.length === 0) throw new AiError("No AI provider configured (set GEMINI_API_KEY, DEEPSEEK_API_KEY or GROQ_API_KEY)", false);
  const names = configured.filter((n) => !isResting(n));
  if (names.length === 0) throw new AiError(`All AI providers are resting after rate limits (${configured.join(", ")})`, true);
  let last: unknown;
  const attempts: AiAttempt[] = [];
  try {
    for (const name of names) {
      const started = Date.now();
      const model = PROVIDERS[name].model();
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
export async function logAiCalls(feature: string, attempts: AiAttempt[]): Promise<void> {
  if (!attempts.length) return;
  try {
    const [{ db }, { aiCalls }] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema")]);
    const fellBack = attempts.length > 1;
    await db.insert(aiCalls).values(
      attempts.map((a) => ({
        feature,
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
