import { capsFor, type ModelCaps } from "./body";

/*
 * A member's own AI, the pure part: which companies, what we suggest there, what a failure means, and
 * where it may be used. Adding a company is a line in OWN and, if it speaks its own format, an adapter.
 */

export const OWN = {
  openrouter: { name: "OpenRouter", keys: "https://openrouter.ai/settings/keys", looks: /^sk-or-[\w-]{20,200}$/, base: "https://openrouter.ai/api/v1" },
  gemini: { name: "Google Gemini", keys: "https://aistudio.google.com/apikey", looks: /^[\w.-]{30,200}$/, base: null },
  openai: { name: "OpenAI", keys: "https://platform.openai.com/api-keys", looks: /^sk-[\w-]{20,300}$/, base: "https://api.openai.com/v1" },
  anthropic: { name: "Anthropic (Claude)", keys: "https://platform.claude.com/settings/keys", looks: /^sk-ant-[\w-]{20,300}$/, base: null },
  deepseek: { name: "DeepSeek", keys: "https://platform.deepseek.com/api_keys", looks: /^sk-[\w-]{20,200}$/, base: "https://api.deepseek.com" },
  groq: { name: "Groq", keys: "https://console.groq.com/keys", looks: /^gsk_[\w-]{20,200}$/, base: "https://api.groq.com/openai/v1" },
} as const satisfies Record<string, { name: string; keys: string; looks: RegExp; base: string | null }>;

export type OwnProvider = keyof typeof OWN;
export const OWN_IDS = Object.keys(OWN) as OwnProvider[];
export const isOwn = (s: unknown): s is OwnProvider => typeof s === "string" && Object.hasOwn(OWN, s);

/**
 * What we suggest (looked up 2 Jan 2027, lib/ai/own changes them from Admin → AI tasks). Fixed names, no
 * "latest" and no automatic router. DeepSeek has only the one name for its small model.
 */
export const SUGGESTED = {
  "openrouter:free": "google/gemma-4-31b-it:free",
  "openrouter:cheap": "openai/gpt-6-luna",
  "openrouter:best": "anthropic/claude-sonnet-5.6",
  gemini: "gemini-3.5-flash-lite",
  openai: "gpt-6-luna",
  anthropic: "claude-haiku-5-5",
  deepseek: "deepseek-flash",
  groq: "openai/gpt-oss-120b",
} as const;
export type Suggested = keyof typeof SUGGESTED;
export const SUGGESTED_KEYS = Object.keys(SUGGESTED) as Suggested[];
export const KINDS = ["free", "cheap", "best"] as const;
/** Which suggestion a stored choice stands for; null = the person named a model. */
export const suggestionFor = (p: OwnProvider, model: string | null): Suggested | null =>
  p === "openrouter" ? (model === null || model === "@free" ? "openrouter:free" : model === "@cheap" ? "openrouter:cheap" : model === "@best" ? "openrouter:best" : null) : model === null ? p : null;

const MODEL = /^[a-zA-Z0-9][\w./:-]{1,119}$/;
/** A model name a person or the owner may give: no automatic choosers, whose model changes unseen. */
export const modelName = (p: OwnProvider, m: string): boolean => MODEL.test(m) && !m.includes("..") && !/latest|(^|\/)auto\b/.test(m) && (p !== "openrouter" || /^[\w-]+\/[\w.:-]+$/.test(m)) && (p !== "gemini" || /^gemini-[a-z0-9.-]+$|^gemma-[a-z0-9.-]+$/.test(m));

/** Chat models among everything an account lists. */
export const isChatModel = (p: OwnProvider, id: string): boolean =>
  modelName(p, id) &&
  !/embed|whisper|tts|audio|realtime|image|imagen|veo|lyria|live|transcribe|moderation|guard|orpheus|instruct|search|codex|cyber|robotics|computer-use|aqa|omni|nano-banana|sora|dall-e|davinci|babbage/.test(id) &&
  (p !== "openai" || /^(gpt-|o\d)/.test(id));

/** Can it look at a picture? OpenRouter says so itself (lib/ai/own). */
export const seesPictures = (p: OwnProvider, model: string): boolean => p === "gemini" || p === "anthropic" || (p === "openai" && !/^(gpt-3|o1-mini|o3-mini)/.test(model)) || (p === "deepseek" && /flash/.test(model));

/** What to put in the request for a model called at its maker's own address. */
export function ownCaps(p: OwnProvider, model: string): ModelCaps {
  // These think before they answer, take no temperature, and count thinking in the limit.
  if (p === "openai") return /^(gpt-[5-9]|o\d)/.test(model) ? { json: "schema", temperature: false, limit: "max_completion_tokens", think: 3000, extra: { reasoning_effort: "low" } } : { json: "schema", temperature: true, limit: "max_completion_tokens" };
  if (p === "deepseek") return { json: "object", temperature: true, limit: "max_tokens", extra: { thinking: { type: "disabled" } } };
  const caps = capsFor(p, model);
  return p === "groq" && /gpt-oss/.test(model) ? { ...caps, think: 2000, extra: { reasoning_effort: "low" } } : caps;
}

/* ------------------------------------------------------------ what went wrong */

/** key: it no longer works; credit: no money or the key's limit is used; limit: too many requests; policy: their privacy choice shuts the model out; photo: it can't see pictures. */
export const OWN_ERRORS = ["key", "credit", "limit", "model", "policy", "photo", "down"] as const;
export type OwnErrorCode = (typeof OWN_ERRORS)[number];

/** From the company's answer. `null` status: no answer came. Its words are read here and kept nowhere. */
export function ownError(status: number | null, body: string): OwnErrorCode {
  const b = body.toLowerCase();
  if (/data policy|data_policy|privacy settings|guardrail restrictions/.test(b)) return "policy";
  if (status === 402 || /insufficient[_ ](quota|credits|balance|funds)|credit balance|billing[_ ]hard|exceeded your current quota.*(plan|billing)|key[_ ]limit|limit exceeded/.test(b)) return status === 429 && !/insufficient_quota/.test(b) ? "limit" : "credit";
  if (status === 401 || /api[_ ]key[_ ](not valid|invalid|expired|not found)|invalid[_ ]api[_ ]key|incorrect api key/.test(b)) return "key";
  if (status === 403) return "key";
  if (status === 429) return "limit";
  if (status === 404 || status === 400 || status === 422 || status === 410) return "model";
  return "down";
}

/** Nothing that looks like a key may reach a log. */
export const scrub = (text: string, key?: string): string =>
  (key && key.length > 7 ? text.split(key).join("•••") : text).replace(/\b(sk|gsk|pk|rk)[-_][\w-]{6,}/g, "•••").replace(/\bAIza[\w-]{10,}|\bAQ\.[\w-]{10,}/g, "•••").replace(/(bearer|x-goog-api-key|x-api-key)["':\s]+[\w.-]{8,}/gi, "$1 •••");

/* ------------------------------------------------------------ where it may be used */

/**
 * The tools, by the `budget` of their contract (lib/ai/contract). Anything else — help, translation,
 * safety, making questions, live exams, embedding, the autopilot — never goes to a member's AI.
 */
export const OWN_TOOLS = ["tutor", "pdf", "writing", "summary", "quizmaker", "coach", "scan", "cv"] as const;
export type OwnTool = (typeof OWN_TOOLS)[number];
export const isOwnTool = (s: string | undefined): s is OwnTool => OWN_TOOLS.includes(s as OwnTool);

/** Models that passed our marking test, and so may give marks (Step 10 fills this). None yet. */
export const MAY_MARK: readonly string[] = [];
export const mayMark = (p: string, model: string): boolean => MAY_MARK.includes(`${p}:${model}`);

/** What the browser may know about a connection. */
export type OwnView = { provider: OwnProvider; last4: string; model: string | null; /** The model really asked. */ runs: string; primary: boolean; status: "active" | "invalid" | "paused"; error: OwnErrorCode | null; today: number; usedAt: string | null; marks: boolean; sees: boolean };
export type OwnModel = { id: string; name: string; sees: boolean; free: boolean; marks: boolean };
export type OwnState = { /** May this person use it at all? */ on: boolean; /** Is the site ready to keep keys? */ ready: boolean; list: OwnView[]; auto: boolean; first: boolean; off: string[] };
