import "server-only";

import { and, count, eq, gte, sql } from "drizzle-orm";

import { dhakaStart } from "@/lib/credits/rules";
import { db } from "@/lib/db";
import { aiCalls, aiTasks, userAiConnections, userAiSettings, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { forget, memo } from "@/lib/memo";

import { AiError, askChat, askClaude, askGemini, type Picture, type Reply } from "./adapters";
import { capsFromList, type ModelCaps } from "./body";
import { logAiCalls, within, type AiAttempt, type AiRequest, type AiResponse } from "./index";
import { marksWith, markers } from "./markers";
import { canKeepKeys, keyVersion, seal, unseal } from "./own-key";
import { ownAllowed } from "./own-policy";
import { isChatModel, isOwn, isOwnTool, modelName, OWN, ownCaps, ownError, scrub, seesPictures, SUGGESTED, SUGGESTED_KEYS, suggestionFor, type OwnErrorCode, type OwnModel, type OwnProvider, type OwnState, type OwnTool, type OwnView, type Suggested } from "./own-rules";

/*
 * A member's own AI account (docs/ARCHITECTURE.md, "One's own AI"). Their key pays, so nothing of it is
 * counted in our cost, credits, alerts or budget, and a failure of theirs never moves to our key, nor to
 * anybody else's. Everything here starts from the signed-in person's id; there is no way to name another's
 * connection. Only lib/ai/run uses it, so the site's own jobs can't reach it.
 */

export class OwnAiError extends Error {
  constructor(readonly code: OwnErrorCode) {
    super(`own AI: ${code}`);
  }
}

type Row = typeof userAiConnections.$inferSelect;
type Mine = { role: string; rows: Row[]; auto: boolean; first: boolean; off: string[] };

async function mine(userId: string): Promise<Mine | null> {
  const list = await db
    .select({ role: users.role, c: userAiConnections, s: userAiSettings })
    .from(users)
    .leftJoin(userAiConnections, eq(userAiConnections.userId, users.id))
    .leftJoin(userAiSettings, eq(userAiSettings.userId, users.id))
    .where(eq(users.id, userId));
  if (!list.length) return null;
  const s = list[0].s;
  const rows = list.flatMap((r) => (r.c && isOwn(r.c.provider) ? [r.c] : []));
  // The chosen one first, then the others in the order they were added.
  rows.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.createdAt.getTime() - b.createdAt.getTime());
  return { role: list[0].role, rows, auto: !!s?.auto, first: !!s?.first, off: s?.off ?? [] };
}

/** Is one's own AI ready for this tool, and may it start by itself? */
export async function ownFor(userId: string, tool: string | undefined): Promise<{ ready: boolean; auto: boolean; first: boolean }> {
  const no = { ready: false, auto: false, first: false };
  if (!isOwnTool(tool) || !canKeepKeys()) return no;
  const m = await mine(userId).catch(() => null);
  if (!m || m.off.includes(tool) || !m.rows.some((r) => r.status === "active") || !(await ownAllowed({ role: m.role, tool }))) return no;
  return { ready: true, auto: m.auto, first: m.first };
}

/** Their connections that are switched on, with the model each really uses: for marking, which names both. */
export async function ownMarkers(userId: string): Promise<{ provider: OwnProvider; model: string }[]> {
  if (!canKeepKeys()) return [];
  const m = await mine(userId).catch(() => null);
  if (!m) return [];
  const names = await suggested();
  const out: { provider: OwnProvider; model: string }[] = [];
  for (const r of m.rows) {
    const by = { provider: r.provider as OwnProvider, model: runsOn(r, names) };
    if (r.status === "active" && (await ownAllowed({ role: m.role, ...by }))) out.push(by);
  }
  return out;
}

/* ------------------------------------------------------------ models */

const SUGGEST = "ai:own-models";
/** What we suggest now: the owner's changes (Admin → AI tasks) over the built-in names. */
export async function suggested(): Promise<Record<Suggested, string>> {
  const rows = await memo(SUGGEST, 60_000, () => db.select({ task: aiTasks.task, model: aiTasks.model }).from(aiTasks).where(sql`${aiTasks.task} like 'own:%'`)).catch(() => []);
  return Object.fromEntries(SUGGESTED_KEYS.map((k) => [k, rows.find((r) => r.task === `own:${k}`)?.model ?? SUGGESTED[k]])) as Record<Suggested, string>;
}
export async function setSuggested(key: Suggested, model: string | null, by: string): Promise<void> {
  await db
    .insert(aiTasks)
    .values({ task: `own:${key}`, provider: key.split(":")[0], model, by, updatedAt: new Date() })
    .onConflictDoUpdate({ target: aiTasks.task, set: { model, prevModel: sql`${aiTasks.model}`, by, updatedAt: new Date() } });
  forget(SUGGEST);
}
const runsOn = (r: { provider: string; model: string | null }, s: Record<Suggested, string>): string => {
  const key = suggestionFor(r.provider as OwnProvider, r.model);
  return key ? s[key] : r.model!;
};

/** OpenRouter's address; a test may put a stand-in on this same computer, nothing else. */
const routerBase = () => {
  const fake = env("OPENROUTER_BASE_URL");
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(fake) ? fake : OWN.openrouter.base;
};

/** What a model on OpenRouter takes, and whether it sees pictures: its own public page, read every six hours. */
const routerModel = (model: string) =>
  memo(`own:model:${model}`, 6 * 3600_000, async () => {
    const res = await fetch(`${routerBase()}/models/${model}/endpoints`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { data } = (await res.json()) as { data: { architecture?: { input_modalities?: string[] }; endpoints?: { supported_parameters?: string[] }[] } };
    return { caps: capsFromList([...new Set((data.endpoints ?? []).flatMap((e) => e.supported_parameters ?? []))]), sees: !!data.architecture?.input_modalities?.includes("image") };
  });
const PLAIN: ModelCaps = { json: "none", temperature: false, limit: "max_tokens", think: 2000 };
async function about(p: OwnProvider, model: string): Promise<{ caps: ModelCaps; sees: boolean }> {
  if (p === "openrouter") return routerModel(model).catch(() => ({ caps: PLAIN, sees: false }));
  return { caps: ownCaps(p, model), sees: seesPictures(p, model) };
}

async function ask(p: OwnProvider, key: string, model: string, req: AiRequest, photo?: Picture): Promise<Reply> {
  if (p === "gemini") return askGemini(key, model, req, photo);
  if (p === "anthropic") return askClaude(key, model, req, photo);
  return askChat(p === "openrouter" ? routerBase() : OWN[p].base!, key, model, (await about(p, model)).caps, req, photo);
}

/* ------------------------------------------------------------ one call */

/** A person's key that met a limit rests for them alone. */
const resting = new Map<string, number>();
const restKey = (r: Row) => `${r.userId}:${r.provider}`;

/**
 * Ask with the person's own key: the chosen connection, then their others that are switched on. Throws
 * OwnAiError with the kind of failure of the first one; never asks with our key.
 */
export async function completeOwn(userId: string, asked: AiRequest, photo?: Picture): Promise<AiResponse & { ownProvider: OwnProvider }> {
  const req = within(asked);
  const m = await mine(userId);
  const live = m?.rows.filter((r) => r.status === "active") ?? [];
  if (!m || !live.length) throw new OwnAiError("key");
  const names = await suggested();
  const attempts: AiAttempt[] = [];
  let why: OwnErrorCode | null = null;
  try {
    for (const row of live) {
      const provider = row.provider as OwnProvider;
      const model = runsOn(row, names);
      if (!(await ownAllowed({ role: m.role, provider, model, tool: isOwnTool(req.feature) ? req.feature : undefined }))) continue;
      if ((resting.get(restKey(row)) ?? 0) > Date.now()) {
        why ??= "limit";
        continue;
      }
      if (photo && !(await about(provider, model)).sees) {
        why ??= "photo";
        continue;
      }
      const key = await unseal(row, userId, provider);
      if (!key) {
        why ??= "key";
        await note(row, { status: "invalid", lastError: "key" });
        continue;
      }
      for (let room = 1; room <= 2; room++) {
        const started = Date.now();
        try {
          const { cut, ...r } = await ask(provider, key, model, { ...req, maxOutputTokens: (req.maxOutputTokens ?? 1024) * room }, photo);
          const latencyMs = Date.now() - started;
          const bad = cut || !r.text;
          attempts.push({ provider, model: r.model || model, ok: !bad, status: null, error: bad ? "model" : null, latencyMs, inputTokens: r.inputTokens, outputTokens: r.outputTokens, cut: !!cut, restUntil: null });
          if (!bad) {
            await note(row, { lastUsedAt: new Date(), lastError: null, ...(row.keyVersion < keyVersion() ? await seal(key, userId, provider) : {}) });
            return { ...r, provider, latencyMs, attempts, ownProvider: provider };
          }
          if (room === 2 || !cut) {
            why ??= "model";
            break;
          }
        } catch (err) {
          const status = err instanceof AiError ? err.status : null;
          const code = ownError(status, err instanceof Error ? err.message : "");
          attempts.push({ provider, model, ok: false, status, error: code, latencyMs: Date.now() - started, restUntil: null });
          why ??= code;
          if (code === "limit") {
            if (resting.size > 2000) resting.clear();
            resting.set(restKey(row), Date.now() + Math.min(err instanceof AiError && err.cooldownMs ? err.cooldownMs : 30_000, 120_000));
          }
          await note(row, { lastError: code, ...(code === "key" ? { status: "invalid" as const } : {}) });
          break;
        }
      }
    }
    throw new OwnAiError(why ?? "down");
  } finally {
    await logAiCalls(req.feature ?? "other", attempts, { payer: "user", who: { userId } });
  }
}

/** One question to one model with the person's key, for the model test. A limit is worth waiting for; anything else ends it. */
export async function askOwnModel(userId: string, provider: OwnProvider, model: string, req: AiRequest): Promise<AiResponse> {
  const row = (await mine(userId))?.rows.find((r) => r.provider === provider);
  const key = row && (await unseal(row, userId, provider));
  if (!key) throw new AiError("no such connection", false);
  const started = Date.now();
  let attempt: AiAttempt = { provider, model, ok: false, status: null, error: null, latencyMs: 0, restUntil: null };
  try {
    const { cut, ...r } = await ask(provider, key, model, req);
    const latencyMs = Date.now() - started;
    attempt = { ...attempt, ok: true, latencyMs, inputTokens: r.inputTokens, outputTokens: r.outputTokens, cut: !!cut };
    return { ...r, provider, latencyMs, attempts: [attempt] };
  } catch (err) {
    const status = err instanceof AiError ? err.status : null;
    const code = ownError(status, err instanceof Error ? err.message : "");
    attempt = { ...attempt, status, error: code, latencyMs: Date.now() - started };
    throw new AiError(code, code === "limit" || code === "down", 0, status);
  } finally {
    await logAiCalls(req.feature ?? "eval", [attempt], { payer: "user", who: { userId } });
  }
}

/** Never stops the answer. */
const note = (row: Row, v: Partial<Row>) =>
  db.update(userAiConnections).set(v).where(and(eq(userAiConnections.id, row.id), eq(userAiConnections.userId, row.userId))).then(() => {}, () => {});

/* ------------------------------------------------------------ the person's page */

export async function ownState(userId: string): Promise<OwnState> {
  const m = await mine(userId);
  const on = !!m && (await ownAllowed({ role: m.role }));
  const ready = canKeepKeys();
  if (!m || !on || !ready) return { on, ready, list: [], auto: false, first: false, off: [] };
  const [names, used] = await Promise.all([
    suggested(),
    m.rows.length ? db.select({ provider: aiCalls.provider, n: count() }).from(aiCalls).where(and(eq(aiCalls.userId, userId), eq(aiCalls.payer, "user"), eq(aiCalls.ok, true), gte(aiCalls.createdAt, dhakaStart("day", new Date())))).groupBy(aiCalls.provider) : [],
  ]);
  const marking = m.rows.length ? await markers().catch(() => []) : [];
  const list = await Promise.all(
    m.rows.map(async (r): Promise<OwnView> => {
      const provider = r.provider as OwnProvider;
      const runs = runsOn(r, names);
      return { provider, last4: r.keyLast4, model: r.model, runs, primary: r.isPrimary, status: r.status, error: r.lastError as OwnErrorCode | null, today: used.find((u) => u.provider === provider)?.n ?? 0, usedAt: r.lastUsedAt?.toISOString() ?? null, marks: marksWith(marking, provider, runs), sees: (await about(provider, runs)).sees };
    }),
  );
  return { on, ready, list, auto: m.auto, first: m.first, off: m.off };
}

const TRY: AiRequest = { system: 'Reply with JSON only: {"ok": true}', user: "Say ok in JSON.", maxOutputTokens: 300, temperature: 0 };

/** One small question with the key: what failed, or null. */
async function tryKey(provider: OwnProvider, key: string, model: string): Promise<OwnErrorCode | null> {
  try {
    await ask(provider, key, model, TRY);
    return null;
  } catch (err) {
    console.warn("[own ai] try", provider, scrub(err instanceof Error ? err.message : "failed", key).slice(0, 160));
    return ownError(err instanceof AiError ? err.status : null, err instanceof Error ? err.message : "");
  }
}

/** Keep a key after trying it. `warn`: it is kept, but something must be put right at the company first. */
export async function connect(userId: string, provider: OwnProvider, raw: string, o: { model?: string | null; auto?: boolean } = {}): Promise<{ ok: true; warn: OwnErrorCode | null } | { ok: false; error: "off" | "shape" | OwnErrorCode }> {
  const key = raw.trim();
  const m = await mine(userId);
  if (!m || !canKeepKeys() || !(await ownAllowed({ role: m.role, provider }))) return { ok: false, error: "off" };
  if (!OWN[provider].looks.test(key)) return { ok: false, error: "shape" };
  const before = m.rows.find((r) => r.provider === provider);
  const model = o.model === undefined ? (before?.model ?? null) : o.model;
  const warn = await tryKey(provider, key, runsOn({ provider, model }, await suggested()));
  if (warn === "key") return { ok: false, error: "key" };
  const values = { ...(await seal(key, userId, provider)), keyLast4: key.slice(-4), model, status: "active" as const, consentAt: new Date(), lastError: warn };
  await db
    .insert(userAiConnections)
    .values({ userId, provider, ...values, isPrimary: !m.rows.some((r) => r.isPrimary && r.provider !== provider) })
    .onConflictDoUpdate({ target: [userAiConnections.userId, userAiConnections.provider], set: values });
  resting.delete(`${userId}:${provider}`);
  if (o.auto !== undefined) await ownSettings(userId, { auto: o.auto });
  return { ok: true, warn };
}

export async function ownSettings(userId: string, v: { auto?: boolean; first?: boolean; off?: OwnTool[] }): Promise<void> {
  const row = { ...v, updatedAt: new Date() };
  await db.insert(userAiSettings).values({ userId, ...row }).onConflictDoUpdate({ target: userAiSettings.userId, set: row });
}

export async function changeOwn(userId: string, provider: OwnProvider, v: { model?: string | null; paused?: boolean; primary?: true }): Promise<"ok" | "gone" | "model"> {
  if (v.model && !["@free", "@cheap", "@best"].includes(v.model) && !modelName(provider, v.model)) return "model";
  const own = and(eq(userAiConnections.userId, userId), eq(userAiConnections.provider, provider));
  return db.transaction(async (tx) => {
    const [row] = await tx.select({ status: userAiConnections.status }).from(userAiConnections).where(own).for("update");
    if (!row) return "gone";
    if (v.primary) await tx.update(userAiConnections).set({ isPrimary: sql`${userAiConnections.provider} = ${provider}` }).where(eq(userAiConnections.userId, userId));
    const set = { ...(v.model !== undefined ? { model: v.model, lastError: null } : {}), ...(v.paused !== undefined && row.status !== "invalid" ? { status: v.paused ? ("paused" as const) : ("active" as const) } : {}) };
    if (Object.keys(set).length) await tx.update(userAiConnections).set(set).where(own);
    return "ok";
  });
}

/** Gone from our side at once: a secret doesn't wait in a Trash. */
export async function disconnect(userId: string, provider: OwnProvider): Promise<void> {
  await db.transaction(async (tx) => {
    const [gone] = await tx.delete(userAiConnections).where(and(eq(userAiConnections.userId, userId), eq(userAiConnections.provider, provider))).returning({ primary: userAiConnections.isPrimary });
    if (gone?.primary) await tx.execute(sql`update user_ai_connections set is_primary = true where id = (select id from user_ai_connections where user_id = ${userId} order by created_at limit 1)`);
  });
}

/** The chat models the person's own account can use, for "choose it myself". */
export async function ownModels(userId: string, provider: OwnProvider): Promise<OwnModel[] | null> {
  const row = (await mine(userId))?.rows.find((r) => r.provider === provider);
  const key = row && (await unseal(row, userId, provider));
  if (!key) return null;
  const signal = AbortSignal.timeout(12_000);
  const url = provider === "gemini" ? "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000" : provider === "anthropic" ? "https://api.anthropic.com/v1/models?limit=1000" : `${provider === "openrouter" ? routerBase() : OWN[provider].base}/models`;
  const headers: Record<string, string> = provider === "gemini" ? { "x-goog-api-key": key } : provider === "anthropic" ? { "x-api-key": key, "anthropic-version": "2023-06-01" } : { authorization: `Bearer ${key}` };
  const res = await fetch(url, { headers, signal }).catch(() => null);
  if (!res?.ok) return null;
  type Any = { id?: string; name?: string; displayName?: string; display_name?: string; created?: number; supportedGenerationMethods?: string[]; architecture?: { input_modalities?: string[]; output_modalities?: string[] } };
  const d = (await res.json().catch(() => ({}))) as { data?: Any[]; models?: Any[] };
  const marking = await markers().catch(() => []);
  return (d.models ?? d.data ?? [])
    .filter((x) => (x.supportedGenerationMethods ? x.supportedGenerationMethods.includes("generateContent") : x.architecture?.output_modalities ? x.architecture.output_modalities.join() === "text" : true))
    .map((x) => ({ id: (provider === "gemini" ? (x.name ?? "").replace(/^models\//, "") : x.id) ?? "", name: x.displayName ?? x.display_name ?? (provider === "gemini" ? "" : x.name) ?? "", at: x.created ?? 0, see: x.architecture?.input_modalities?.includes("image") }))
    .filter((x) => isChatModel(provider, x.id))
    .sort((a, b) => b.at - a.at)
    .slice(0, 600)
    .map((x) => ({ id: x.id, name: x.name || x.id, sees: x.see ?? seesPictures(provider, x.id), free: provider === "openrouter" && x.id.endsWith(":free"), marks: marksWith(marking, provider, x.id) }));
}

/* ------------------------------------------------------------ OpenRouter in one tap (OAuth, PKCE) */

const url64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const TEN_MIN = 10 * 60_000;
export const OAUTH_COOKIE = "nd_own_ai";
type Going = { state: string; verifier: string; lang: "bn" | "en"; auto: boolean; tab: boolean; until: number };

/** Where to send them, and the cookie to keep meanwhile: encrypted, and only good for this person. */
export async function startRouter(userId: string, o: { callback: string; limit: number; lang: "bn" | "en"; auto: boolean; tab: boolean }): Promise<{ url: string; cookie: string } | null> {
  const m = await mine(userId);
  if (!m || !canKeepKeys() || !(await ownAllowed({ role: m.role, provider: "openrouter" }))) return null;
  const verifier = url64(crypto.getRandomValues(new Uint8Array(32)));
  const state = url64(crypto.getRandomValues(new Uint8Array(24)));
  const challenge = url64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const going: Going = { state, verifier, lang: o.lang, auto: o.auto, tab: o.tab, until: Date.now() + TEN_MIN };
  const s = await seal(JSON.stringify(going), userId, "oauth");
  const q = new URLSearchParams({ callback_url: o.callback, code_challenge: challenge, code_challenge_method: "S256", state, key_label: "Nirdeshona", limit: String(o.limit) });
  const fake = routerBase() !== OWN.openrouter.base;
  return { url: `${fake ? routerBase().replace(/\/api\/v1$/, "") : "https://openrouter.ai"}/auth?${q}`, cookie: `${s.keyVersion}.${s.iv}.${s.encryptedKey}` };
}

export type RouterEnd = { lang: "bn" | "en"; tab: boolean; result: "ok" | "denied" | "expired" | "mismatch" | OwnErrorCode | "off" | "shape" };
/** They came back: the same person, the same state, in time; then the code is exchanged once. */
export async function finishRouter(userId: string, cookie: string | undefined, q: URLSearchParams): Promise<RouterEnd> {
  const [v, iv, encryptedKey] = (cookie ?? "").split(".");
  const plain = iv && encryptedKey ? await unseal({ keyVersion: Number(v), iv, encryptedKey }, userId, "oauth") : null;
  const going = plain ? (JSON.parse(plain) as Going) : null;
  const end = (result: RouterEnd["result"]): RouterEnd => ({ lang: going?.lang ?? "bn", tab: going?.tab ?? false, result });
  const code = q.get("code");
  if (!going || going.until < Date.now()) return end("expired");
  // Saying no sends them back without a code (and without the state).
  if (!code) return end("denied");
  if (q.get("state") !== going.state) return end("mismatch");
  const res = await fetch(`${routerBase()}/auth/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, code_verifier: going.verifier, code_challenge_method: "S256" }), signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res) return end("down");
  const key = res.ok ? ((await res.json().catch(() => ({}))) as { key?: unknown }).key : null;
  if (typeof key !== "string") return end(res.status === 403 || res.status === 400 ? "expired" : "down");
  const r = await connect(userId, "openrouter", key, { auto: going.auto });
  return end(r.ok ? "ok" : r.error);
}
