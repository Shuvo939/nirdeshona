import type { JsonSchema } from "./contract";

/*
 * What to put in a request for a given model (pure). Not every model takes a JSON schema, a
 * temperature or the same name for the length limit; sending one it doesn't know is an error on
 * some providers and silently ignored on others.
 */

export type ModelCaps = {
  /** schema: holds to a JSON schema; object: any valid JSON; none: only asked for in the prompt. */
  json: "schema" | "object" | "none";
  temperature: boolean;
  limit: "max_tokens" | "max_completion_tokens" | null;
  /** OpenRouter: route only to hosts that take everything in the request. */
  requireParameters?: boolean;
  /** It thinks before it answers: this many tokens more, so the answer still fits. */
  think?: number;
  /** What else this model needs to be told (how much to think). */
  extra?: Record<string, unknown>;
};

const BASIC: ModelCaps = { json: "object", temperature: true, limit: "max_tokens" };

/** The platform's own OpenAI-compatible providers. An unknown model gets the plain request. */
export const capsFor = (provider: string, model: string): ModelCaps => (provider === "groq" && /gpt-oss-(?:20|120)b/.test(model) ? { ...BASIC, json: "schema" } : BASIC);

/** From a model's `supported_parameters` in OpenRouter's model list. */
export function capsFromList(supported: string[]): ModelCaps {
  const has = (p: string) => supported.includes(p);
  return {
    json: has("structured_outputs") ? "schema" : has("response_format") ? "object" : "none",
    temperature: has("temperature"),
    limit: has("max_tokens") ? "max_tokens" : has("max_completion_tokens") ? "max_completion_tokens" : null,
    requireParameters: true,
    ...(has("reasoning") ? { think: 3000, extra: { reasoning: { effort: "low" } } } : {}),
  };
}

type Ask = { system: string; user: string; temperature?: number; maxOutputTokens?: number; schema?: JsonSchema; /** A data: address. */ image?: string };

export function chatBody(req: Ask, model: string, caps: ModelCaps) {
  const strict = req.schema && caps.json === "schema";
  return {
    model,
    messages: [
      { role: "system", content: req.system },
      { role: "user", content: req.image ? [{ type: "image_url", image_url: { url: req.image } }, { type: "text", text: req.user }] : req.user },
    ],
    ...(caps.json === "none" ? {} : { response_format: strict ? { type: "json_schema", json_schema: { name: "reply", strict: true, schema: req.schema } } : { type: "json_object" } }),
    ...(caps.temperature ? { temperature: req.temperature ?? 0 } : {}),
    ...(caps.limit ? { [caps.limit]: (req.maxOutputTokens ?? 1024) + (caps.think ?? 0) } : {}),
    ...(caps.requireParameters ? { provider: { require_parameters: true } } : {}),
    ...caps.extra,
  };
}

export const geminiConfig = (req: Ask, maxTokens = 1024) => ({
  responseMimeType: "application/json",
  ...(req.schema ? { responseJsonSchema: req.schema } : {}),
  temperature: req.temperature ?? 0,
  maxOutputTokens: req.maxOutputTokens ?? maxTokens,
});
