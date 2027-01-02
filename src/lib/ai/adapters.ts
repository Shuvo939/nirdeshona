import "server-only";

import { chatBody, geminiConfig, type ModelCaps } from "./body";
import type { AiRequest } from "./index";
import { rateLimitCooldown } from "./limits";
import { isTask, TASKS } from "./tasks";

/*
 * How to ask each company's API, once: the key comes as a parameter, so the site's own key and a
 * member's (lib/ai/own) go the same way. Addresses are fixed here; nobody can give one.
 */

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

export type Picture = { data: ArrayBuffer; mime: string };
export type Reply = { model: string; text: string; /** Stopped at the length limit. */ cut?: boolean; inputTokens?: number; outputTokens?: number };

function classify(status: number, body: string, retryAfter?: string | null): AiError {
  const cooldown = status === 429 ? rateLimitCooldown(body, retryAfter) : status >= 500 ? 15_000 : 0;
  return new AiError(`HTTP ${status}: ${body.slice(0, 300)}`, status === 429 || status >= 500, cooldown, status);
}

export const timeoutOf = (req: Pick<AiRequest, "feature">) => AbortSignal.timeout(isTask(req.feature) ? TASKS[req.feature].timeoutMs : 120_000);

/** Send with the schema; a model that refuses it (400) gets the same request without. */
async function send(url: string, headers: Record<string, string>, req: AiRequest, body: (req: AiRequest) => unknown): Promise<string> {
  const signal = timeoutOf(req);
  const post = (r: AiRequest) => fetch(url, { signal, method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body(r)) });
  let res = await post(req);
  let text = await res.text();
  if (res.status === 400 && req.schema) {
    res = await post({ ...req, schema: undefined });
    text = await res.text();
  }
  if (!res.ok) throw classify(res.status, text, res.headers.get("retry-after"));
  return text;
}

export function toBase64(bytes: ArrayBuffer): string {
  const u8 = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(bin);
}

type GeminiUsage = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
/** Thinking is billed as output. */
const geminiOutput = (u?: GeminiUsage) => (u?.candidatesTokenCount === undefined && u?.thoughtsTokenCount === undefined ? undefined : (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0));

export async function askGemini(key: string, model: string, req: AiRequest, file?: Picture): Promise<Reply> {
  const body = await send(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { "x-goog-api-key": key }, req, (r) => ({
    systemInstruction: { parts: [{ text: r.system }] },
    contents: [{ role: "user", parts: [...(file ? [{ inlineData: { mimeType: file.mime, data: toBase64(file.data) } }] : []), { text: r.user }] }],
    generationConfig: geminiConfig(r),
  }));
  const data = JSON.parse(body) as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[]; usageMetadata?: GeminiUsage; modelVersion?: string };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  // The model that really answered: an alias ("…-latest") names it here.
  return { model: data.modelVersion || model, text, cut: data.candidates?.[0]?.finishReason === "MAX_TOKENS", inputTokens: data.usageMetadata?.promptTokenCount, outputTokens: geminiOutput(data.usageMetadata) };
}

/** Every API that speaks OpenAI's chat format. */
export async function askChat(base: string, key: string, model: string, caps: ModelCaps, req: AiRequest, file?: Picture): Promise<Reply> {
  const image = file && `data:${file.mime};base64,${toBase64(file.data)}`;
  const body = await send(`${base}/chat/completions`, { authorization: `Bearer ${key}` }, req, (r) => chatBody({ ...r, image }, model, caps));
  const data = JSON.parse(body) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number }; error?: { code?: number; message?: string } };
  // OpenRouter can answer 200 with the failure of the company behind it inside.
  if (data.error && !data.choices?.length) throw classify(Number(data.error.code) || 502, data.error.message ?? "");
  return { model, text: data.choices?.[0]?.message?.content ?? "", cut: data.choices?.[0]?.finish_reason === "length", inputTokens: data.usage?.prompt_tokens, outputTokens: data.usage?.completion_tokens };
}

/** Anthropic's own format; it thinks as much as it wants, so there is room for that beside the answer. */
export async function askClaude(key: string, model: string, req: AiRequest, file?: Picture): Promise<Reply> {
  const body = await send("https://api.anthropic.com/v1/messages", { "x-api-key": key, "anthropic-version": "2023-06-01" }, req, (r) => ({
    model,
    max_tokens: (r.maxOutputTokens ?? 1024) + 3000,
    system: r.system,
    messages: [{ role: "user", content: [...(file ? [{ type: "image", source: { type: "base64", media_type: file.mime, data: toBase64(file.data) } }] : []), { type: "text", text: r.user }] }],
    ...(r.schema ? { output_config: { format: { type: "json_schema", schema: r.schema } } } : {}),
  }));
  const data = JSON.parse(body) as { content?: { type: string; text?: string }[]; stop_reason?: string; model?: string; usage?: { input_tokens?: number; output_tokens?: number } };
  return { model: data.model || model, text: (data.content ?? []).flatMap((c) => (c.type === "text" ? [c.text ?? ""] : [])).join(""), cut: data.stop_reason === "max_tokens", inputTokens: data.usage?.input_tokens, outputTokens: data.usage?.output_tokens };
}
