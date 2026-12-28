import type { JsonSchema } from "./contract";

/* Chat models on Cloudflare Workers AI: what to send and how to read the reply (pure). */

type Ask = { system: string; user: string; temperature?: number; maxOutputTokens?: number; schema?: JsonSchema };

/** Reasoning models count their thinking as output: a small limit leaves no room for the answer. */
const thinks = (model: string) => /gpt-oss|glm|gemma-4|qwen3|deepseek/i.test(model);
const THINK_ROOM = 1200;

export function workersInput(model: string, r: Ask): Record<string, unknown> {
  const max = r.maxOutputTokens ?? 1024;
  return {
    messages: [
      { role: "system", content: r.system },
      { role: "user", content: r.user },
    ],
    max_tokens: thinks(model) ? Math.max(THINK_ROOM, max) : max,
    temperature: r.temperature ?? 0,
    ...(/gpt-oss/i.test(model) ? { reasoning_effort: "low" } : {}),
  };
}

export type WorkersReply = { text: string; cut: boolean; inputTokens?: number; outputTokens?: number; neurons?: number };

type Raw = {
  response?: unknown;
  choices?: { message?: { content?: unknown }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; neurons?: number };
};

/** Models answer as `choices[0].message.content` or as `response`. The reasoning is never the answer. */
export function workersText(out: unknown): WorkersReply {
  const o = (out ?? {}) as Raw;
  const choice = o.choices?.[0];
  const said = choice?.message?.content ?? o.response;
  const text = typeof said === "string" ? said : said && typeof said === "object" ? JSON.stringify(said) : "";
  return { text: text.trim(), cut: choice?.finish_reason === "length", inputTokens: o.usage?.prompt_tokens, outputTokens: o.usage?.completion_tokens, neurons: o.usage?.neurons };
}

/** The model was switched off by Cloudflare: use the next one and tell the owner. */
export const isRetired = (status: number | null, error: string) => status === 410 || /\b410\b|deprecated|no such model|model not found|has been (?:removed|retired)/i.test(error);
/** Trouble with the whole account (not signed up, over an account limit), not with one model. */
export const isAccountTrouble = (error: string) => /neuron|allocation|account limit|unauthori[sz]ed|authentication|\b401\b|\b403\b/i.test(error);
