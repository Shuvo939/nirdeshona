import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiBatches, aiCalls } from "@/lib/db/schema";
import { env } from "@/lib/env";

import { geminiConfig } from "./body";
import type { JsonSchema } from "./contract";
import { callCost } from "./prices";
import { taskChain } from "./task-store";
import type { TaskId } from "./tasks";

/*
 * Work that can wait goes to Gemini's Batch API: half the price, ready within a day (usually minutes to
 * hours). Sent and collected by the 3-hourly cron; `ai_batches` remembers what each reply is about.
 * https://ai.google.dev/gemini-api/docs/batch-api
 */
const API = "https://generativelanguage.googleapis.com/v1beta";
/** What batch work costs beside the ordinary price. */
const SHARE = 0.5;

export type BatchAsk = { /** What it is about; comes back with the reply. */ item: string; system: string; user: string; maxOutputTokens: number; temperature: number; schema?: JsonSchema };
export type BatchRow = typeof aiBatches.$inferSelect;
export type BatchReply = { item: string; text: string | null };

export const batchReady = () => !!env("GEMINI_API_KEY");

const headers = () => ({ "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY")! });

/** Send a batch (at most a few hundred short requests). Returns the row, or null when nothing was sent. */
export async function sendBatch(kind: string, task: TaskId, asks: BatchAsk[]): Promise<BatchRow | null> {
  if (!asks.length || !batchReady()) return null;
  const model = (await taskChain(task)).find((s) => s.provider === "gemini")?.model ?? env("GEMINI_MODEL") ?? "gemini-flash-lite-latest";
  const requests = asks.map((a, i) => ({
    request: { systemInstruction: { parts: [{ text: a.system }] }, contents: [{ role: "user", parts: [{ text: a.user }] }], generationConfig: geminiConfig(a) },
    metadata: { key: String(i) },
  }));
  const res = await fetch(`${API}/models/${model}:batchGenerateContent`, { method: "POST", headers: headers(), signal: AbortSignal.timeout(60_000), body: JSON.stringify({ batch: { display_name: `${kind}-${asks.length}`, input_config: { requests: { requests } } } }) });
  const text = await res.text();
  if (!res.ok) throw new Error(`Batch refused, HTTP ${res.status}: ${text.slice(0, 300)}`);
  const name = (JSON.parse(text) as { name?: string }).name;
  if (!name) throw new Error("Batch without a name");
  const [row] = await db.insert(aiBatches).values({ kind, name, model, items: asks.map((a) => a.item) }).returning();
  return row!;
}

type One = { response?: { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[]; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } }; error?: unknown; metadata?: { key?: string } };
type State = "running" | "done" | "failed";

/** What a batch says of itself (pure; the REST reply wraps the list twice). */
export function readBatch(raw: unknown, items: string[]): { state: State; replies: BatchReply[]; input: number; output: number } {
  const v = raw as { done?: boolean; error?: unknown; response?: Record<string, unknown>; metadata?: { state?: string; output?: Record<string, unknown> } };
  const state = v.metadata?.state ?? "";
  const bad = !!v.error || /FAILED|CANCELLED|EXPIRED/.test(state);
  if (bad) return { state: "failed", replies: [], input: 0, output: 0 };
  if (!v.done && !/SUCCEEDED/.test(state)) return { state: "running", replies: [], input: 0, output: 0 };
  const unwrap = (x: unknown): One[] => (Array.isArray(x) ? (x as One[]) : x && typeof x === "object" && "inlinedResponses" in x ? unwrap((x as { inlinedResponses: unknown }).inlinedResponses) : []);
  const list = unwrap(v.response).length ? unwrap(v.response) : unwrap(v.metadata?.output);
  let input = 0;
  let output = 0;
  const replies = list.map((one, i): BatchReply => {
    const u = one.response?.usageMetadata;
    input += u?.promptTokenCount ?? 0;
    output += (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
    const c = one.response?.candidates?.[0];
    const text = c?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return { item: items[Number(one.metadata?.key ?? i)] ?? "", text: text && c?.finishReason !== "MAX_TOKENS" ? text : null };
  });
  return { state: list.length ? "done" : "failed", replies: replies.filter((r) => r.item), input, output };
}

/** Batches of a kind still out. */
export const openBatches = async (kind: string): Promise<BatchRow[]> => (await db.select().from(aiBatches).where(eq(aiBatches.status, "sent"))).filter((b) => b.kind === kind);

/** Ask after one; its cost is logged once, when it comes in. Null = not ready. */
export async function collectBatch(b: BatchRow, feature: string): Promise<{ replies: BatchReply[]; ok: boolean; /** What it cost, reckoned. */ usd: number } | null> {
  const res = await fetch(`${API}/${b.name}`, { headers: headers(), signal: AbortSignal.timeout(60_000) });
  const old = Date.now() - b.createdAt.getTime() > 3 * 86_400_000;
  if (!res.ok && res.status !== 404 && !old) return null;
  const r = res.ok ? readBatch(await res.json(), b.items) : { state: "failed" as const, replies: [], input: 0, output: 0 };
  if (r.state === "running" && !old) return null;
  const ok = r.state === "done";
  await db.update(aiBatches).set({ status: ok ? "done" : "failed", doneAt: new Date(), note: ok ? `${r.input} in, ${r.output} out` : `HTTP ${res.status}` }).where(eq(aiBatches.id, b.id));
  const usd = callCost({ model: b.model, inputTokens: r.input, outputTokens: r.output }) * SHARE;
  if (r.input || r.output) await db.insert(aiCalls).values({ feature, payer: "platform", provider: "gemini", model: b.model, ok, latencyMs: 0, inputTokens: r.input, outputTokens: r.output, costUsd: usd });
  return { replies: r.replies, ok, usd };
}
