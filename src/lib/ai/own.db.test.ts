import { and, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Contract } from "./contract";

/*
 * A member's own AI on a real database, every company pretended: what they pay for is theirs alone, and the
 * key is nowhere but in its sealed column.
 */
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const h = vi.hoisted(() => ({ on: 2 }));
vi.mock("@/lib/settings", async (orig) => {
  const real = await orig<typeof import("@/lib/settings")>();
  return { ...real, setting: async (k: string) => (k === "ai.own" ? h.on : real.setting(k as never)) };
});

const KEY = `sk-or-v1-${"7c".repeat(32)}`;
const OPENAI = `sk-proj-${"9d".repeat(30)}`;
type Call = { url: string; auth: string; body: { model?: string; code?: string; code_verifier?: string } };
const calls: Call[] = [];
let answer: (c: Call) => Response = () => new Response("{}", { status: 500 });
const says = (text: string, model = "fake/one") => Response.json({ model, choices: [{ message: { content: text }, finish_reason: "stop" }], usage: { prompt_tokens: 5, completion_tokens: 5 } });
const good = (c: Call) =>
  c.url.endsWith("/endpoints") ? Response.json({ data: { architecture: { input_modalities: ["text"] }, endpoints: [{ supported_parameters: ["max_tokens", "temperature", "response_format"] }] } }) : says('{"ok": true}');
const asks = () => calls.filter((c) => c.url.endsWith("/chat/completions"));

describe.runIf(process.env.ITEST)("one's own AI (local Postgres, companies pretended)", { timeout: 90_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let own: typeof import("./own");
  const tag = `itest-own-${Date.now()}`;
  const people: string[] = [];
  const logs: string[] = [];
  const person = async (role = "student") => {
    const id = `${tag}-${people.length}`;
    people.push(id);
    await db.insert(s.users).values({ id, name: "Own AI", email: `${id}@example.invalid`, emailVerified: true, role: role as "student" });
    return id;
  };
  const left = async (id: string) => (await (await import("@/lib/credits")).creditBalance(id)).total;
  const job = async (userId: string, o: { own?: boolean } = {}) => {
    const { runForUser } = await import("./run");
    const { PDF_CONTRACT } = await import("@/lib/pdfchat/contract");
    const contract = { ...PDF_CONTRACT, check: () => [], tidy: undefined } as unknown as Contract<string, null>;
    return runForUser({ contract, context: () => null, userId, action: "summary", request: () => ({ system: "s", user: "u" }), parse: (t) => t, ...o });
  };

  beforeAll(async () => {
    vi.stubEnv("AI_KEYS_SECRET", "test-only-".repeat(5));
    for (const k of ["GEMINI_API_KEY", "GROQ_API_KEY", "DEEPSEEK_API_KEY", "OPENROUTER_BASE_URL"]) vi.stubEnv(k, "");
    vi.stubGlobal("fetch", async (url: string | URL | Request, init?: RequestInit) => {
      const head = new Headers(init?.headers);
      const c = { url: String(url), auth: head.get("authorization") ?? "", body: typeof init?.body === "string" ? (JSON.parse(init.body) as Call["body"]) : {} };
      calls.push(c);
      return answer(c);
    });
    for (const k of ["log", "warn", "error"] as const) vi.spyOn(console, k).mockImplementation((...a) => void logs.push(a.map((x) => (x instanceof Error ? `${x.message} ${x.stack}` : JSON.stringify(x))).join(" ")));
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    own = await import("./own");
  });
  beforeEach(() => {
    calls.length = 0;
    answer = good;
    h.on = 2;
  });
  afterAll(async () => {
    if (people.length) {
      await db.delete(s.aiCalls).where(inArray(s.aiCalls.userId, people));
      await db.delete(s.users).where(inArray(s.users.id, people));
    }
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("is tried, then kept sealed; a wrong one isn't kept", async () => {
    const id = await person();
    answer = () => new Response(`{"error":{"message":"No auth credentials found for ${KEY}"}}`, { status: 401 });
    expect(await own.connect(id, "openrouter", KEY)).toEqual({ ok: false, error: "key" });
    expect(await own.connect(id, "openrouter", "hello world")).toEqual({ ok: false, error: "shape" });
    expect((await own.ownState(id)).list).toEqual([]);
    answer = good;
    expect(await own.connect(id, "openrouter", KEY, { auto: true })).toEqual({ ok: true, warn: null });
    const [row] = await db.select().from(s.userAiConnections).where(eq(s.userAiConnections.userId, id));
    expect(JSON.stringify(row)).not.toContain(KEY.slice(0, 20));
    const state = await own.ownState(id);
    expect(state).toMatchObject({ on: true, ready: true, auto: true, list: [{ provider: "openrouter", last4: KEY.slice(-4), primary: true, status: "active" }] });
    expect(JSON.stringify(state)).not.toMatch(/encrypted|sk-or/);
  });

  it("one person's row is of no use to another", async () => {
    const [a, b] = [await person(), await person()];
    await own.connect(a, "openrouter", KEY);
    const [row] = await db.select().from(s.userAiConnections).where(eq(s.userAiConnections.userId, a));
    await expect(own.completeOwn(b, { system: "s", user: "u" })).rejects.toMatchObject({ code: "key" });
    expect(await own.ownModels(b, "openrouter")).toBeNull();
    expect(await own.changeOwn(b, "openrouter", { paused: true })).toBe("gone");
    await own.disconnect(b, "openrouter");
    expect((await own.ownState(a)).list).toHaveLength(1);
    // Even copied in the database itself.
    await db.insert(s.userAiConnections).values({ ...row, id: undefined, userId: b });
    calls.length = 0;
    await expect(own.completeOwn(b, { system: "s", user: "u" })).rejects.toMatchObject({ code: "key" });
    expect(asks()).toEqual([]);
  });

  it("answers when asked for, takes no credits, and is counted apart", async () => {
    const id = await person();
    await own.connect(id, "openrouter", KEY);
    const had = await left(id);
    answer = (c) => (c.url.endsWith("/endpoints") ? good(c) : says("good"));
    expect(await job(id, { own: true })).toMatchObject({ ok: true, value: "good", source: "user", provider: "openrouter" });
    expect(await left(id)).toBe(had);
    expect(asks().at(-1)!.auth).toBe(`Bearer ${KEY}`);
    const rows = await db.select().from(s.aiCalls).where(eq(s.aiCalls.userId, id));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.payer === "user")).toBe(true);
    expect(JSON.stringify(rows)).not.toContain("sk-or");
    expect((await own.ownState(id)).list[0].today).toBe(1);
    // Not connected, but asked for: said so, nothing taken.
    const other = await person();
    expect(await job(other, { own: true })).toEqual({ ok: false, error: "own_key" });
    expect(await left(other)).toBe(had);
    // The tool is switched off by the person.
    await own.ownSettings(id, { off: ["pdf"] });
    expect(await job(id, { own: true })).toEqual({ ok: false, error: "own_key" });
  });

  it("a failure is theirs to see; a limit rests them alone", async () => {
    const [a, b] = [await person(), await person()];
    for (const id of [a, b]) await own.connect(id, "openrouter", KEY);
    const had = await left(a);
    answer = (c) => (c.url.endsWith("/endpoints") ? good(c) : new Response(`{"error":{"message":"Rate limit exceeded for ${KEY}"}}`, { status: 429 }));
    expect(await job(a, { own: true })).toEqual({ ok: false, error: "own_limit" });
    const n = asks().length;
    expect(await job(a, { own: true })).toEqual({ ok: false, error: "own_limit" });
    expect(asks().length).toBe(n);
    answer = good;
    expect(await job(b, { own: true })).toMatchObject({ ok: true });
    answer = (c) => (c.url.endsWith("/endpoints") ? good(c) : new Response('{"error":{"message":"Insufficient credits"}}', { status: 402 }));
    expect(await job(b, { own: true })).toEqual({ ok: false, error: "own_credit" });
    expect(await left(a)).toBe(had);
    expect(calls.every((c) => c.url.startsWith("https://openrouter.ai/"))).toBe(true);
  });

  it("the second account answers when the first one can't", async () => {
    const id = await person();
    await own.connect(id, "openrouter", KEY);
    await own.connect(id, "openai", OPENAI);
    answer = (c) => (c.url.endsWith("/endpoints") ? good(c) : c.url.includes("openrouter") ? new Response("", { status: 500 }) : says("second"));
    expect(await job(id, { own: true })).toMatchObject({ ok: true, value: "second", provider: "openai" });
    await own.changeOwn(id, "openai", { primary: true });
    expect((await own.ownState(id)).list.map((c) => [c.provider, c.primary])).toEqual([["openai", true], ["openrouter", false]]);
    await own.disconnect(id, "openai");
    expect((await own.ownState(id)).list).toMatchObject([{ provider: "openrouter", primary: true }]);
    expect(await db.$count(s.userAiConnections, and(eq(s.userAiConnections.userId, id), eq(s.userAiConnections.provider, "openai")))).toBe(0);
    expect(await own.changeOwn(id, "openrouter", { model: "openrouter/auto" })).toBe("model");
  });

  it("closed during an exam, for a student while the owner tries it, and when the switch is off", async () => {
    const id = await person();
    await own.connect(id, "openrouter", KEY);
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "Own AI test" }).returning({ id: s.exams.id });
    try {
      await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, expiresAt: new Date(Date.now() + 3_600_000), layout: { questions: [], options: {} } });
      calls.length = 0;
      expect(await job(id, { own: true })).toEqual({ ok: false, error: "exam" });
      expect(calls).toEqual([]);
    } finally {
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
    }
    h.on = 1;
    expect(await own.ownState(id)).toMatchObject({ on: false, list: [] });
    expect(await job(id, { own: true })).toEqual({ ok: false, error: "own_key" });
    expect((await own.ownState(await person("super_admin"))).on).toBe(true);
    h.on = 0;
    expect((await own.ownState(people.at(-1)!)).on).toBe(false);
  });

  it("OpenRouter in one tap: the same person, the same state, in time, once", async () => {
    const [a, b] = [await person(), await person()];
    const go = (await own.startRouter(a, { callback: "https://x.test/cb", limit: 5, lang: "en", auto: false, tab: true }))!;
    const url = new URL(go.url);
    expect(url.origin).toBe("https://openrouter.ai");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("limit")).toBe("5");
    const state = url.searchParams.get("state")!;
    expect(go.cookie).not.toContain(state);
    const q = (o: Record<string, string>) => new URLSearchParams(o);
    answer = (c) => (c.url.endsWith("/auth/keys") ? Response.json({ key: KEY }) : good(c));
    expect((await own.finishRouter(b, go.cookie, q({ code: "c", state }))).result).toBe("expired");
    expect((await own.finishRouter(a, go.cookie, q({ code: "c", state: "other" }))).result).toBe("mismatch");
    expect((await own.finishRouter(a, go.cookie, q({ code: "c" }))).result).toBe("mismatch");
    expect((await own.finishRouter(a, undefined, q({ code: "c", state }))).result).toBe("expired");
    expect((await own.finishRouter(a, go.cookie, q({}))).result).toBe("denied");
    expect(calls).toEqual([]);
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 11 * 60_000);
    expect((await own.finishRouter(a, go.cookie, q({ code: "c", state }))).result).toBe("expired");
    now.mockRestore();
    expect(await own.finishRouter(a, go.cookie, q({ code: "c", state }))).toEqual({ lang: "en", tab: true, result: "ok" });
    const sent = calls.find((c) => c.url.endsWith("/auth/keys"))!.body;
    const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sent.code_verifier))).toString("base64url");
    expect(hash).toBe(url.searchParams.get("code_challenge"));
    answer = () => new Response("{}", { status: 403 });
    expect((await own.finishRouter(a, go.cookie, q({ code: "used", state }))).result).toBe("expired");
  });

  it("Disha: what their AI wrote goes to them alone, never into the kept answers", async () => {
    const id = await person();
    await own.connect(id, "openrouter", KEY);
    const word = `qz${tag.replace(/\D/g, "").replace(/\d/g, (d) => "abcdefghij"[Number(d)]!)}`;
    const text = `The ${word} rule says that every ${word} keeps its own size, so the answer stays the same each time.`;
    answer = (c) => (c.url.endsWith("/endpoints") ? good(c) : says(JSON.stringify({ answer: text, sources: [], question: `What is the ${word} rule?`, asks: [], rule: "", changes: false })));
    const { dishaReply } = await import("@/lib/help/disha");
    const before = await db.$count(s.sathiAnswers);
    const had = await left(id);
    const r = await dishaReply({ message: `Explain the ${word} rule in physics`, history: [], uiLocale: "en", viewer: { id, name: "Own AI" }, path: "/en/study", person: { userId: id }, own: true });
    expect(r).toMatchObject({ own: true, source: "ai" });
    expect(r.text).toContain(word);
    await new Promise((ok) => setTimeout(ok, 500));
    expect(await db.$count(s.sathiAnswers)).toBe(before);
    expect(await db.$count(s.sathiAnswers, sql`${s.sathiAnswers.question} || ${s.sathiAnswers.answers}::text like ${`%${word}%`}`)).toBe(0);
    expect(await left(id)).toBe(had);
  });

  it("no key in any log", () => {
    expect(logs.join("\n")).not.toContain(KEY.slice(0, 24));
    expect(logs.join("\n")).not.toContain(OPENAI.slice(0, 24));
  });
});
