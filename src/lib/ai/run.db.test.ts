import { afterEach, describe, expect, it, vi } from "vitest";

import type { Contract } from "./contract";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("runForUser (local Postgres, AI mocked)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("charges only for delivered answers, and closes during an exam", { timeout: 60_000 }, async () => {
    const real = await import("@/lib/ai");
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: "good", latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai/index", () => ({ ...real, configuredProviders: () => ["mock"], completeJson: ai }));
    const { runForUser } = await import("./run");
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { creditBalance } = await import("@/lib/credits");
    const id = `itest-run-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Run test", email: `${id}@example.invalid`, emailVerified: true });
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "Run test" }).returning({ id: s.exams.id });
    const request = vi.fn(() => ({ system: "s", user: "u" }));
    const { PDF_CONTRACT } = await import("@/lib/pdfchat/contract");
    const contract = { ...PDF_CONTRACT, check: () => [], tidy: undefined } as unknown as Contract<string, null>;
    const job = { contract, context: () => null, userId: id, action: "summary" as const, request, parse: (t: string) => (t === "good" ? t : null) };
    // 100 a month on Free, 10 for a summary.
    const used = async () => (100 - (await creditBalance(id)).total) / 10;
    try {
      expect(await runForUser(job)).toEqual({ ok: true, value: "good", remaining: 90, cost: 10, stands: null, source: "platform", provider: "mock", model: "m", receipt: expect.stringMatching(/^run:/) });
      expect(await used()).toBe(1);

      ai.mockResolvedValueOnce({ provider: "mock", model: "m", text: "bad", latencyMs: 1, attempts: [] });
      expect(await runForUser(job)).toEqual({ ok: false, error: "invalid" });
      ai.mockRejectedValueOnce(new real.AiError("HTTP 500", true));
      expect(await runForUser(job)).toEqual({ ok: false, error: "unavailable" });
      ai.mockRejectedValueOnce(new real.AiBudgetError("pdf"));
      expect(await runForUser(job)).toEqual({ ok: false, error: "busy" });
      await expect(runForUser({ ...job, save: async () => { throw new Error("db down"); } })).rejects.toThrow("db down");
      expect(await used()).toBe(1);

      // They pressed Stop while it was being written: nothing is taken.
      const stop = new AbortController();
      ai.mockImplementationOnce(async () => (stop.abort(), { provider: "mock", model: "m", text: "good", latencyMs: 1, attempts: [] }));
      expect((await runForUser({ ...job, stopped: stop.signal })).ok).toBe(false);
      expect(await used()).toBe(1);

      const many = await Promise.all(Array.from({ length: 10 }, () => runForUser(job)));
      expect(many.filter((r) => r.ok)).toHaveLength(9);
      expect(many.filter((r) => !r.ok && r.error === "quota")).toHaveLength(1);

      const calls = request.mock.calls.length;
      await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, expiresAt: new Date(Date.now() + 3_600_000), layout: { questions: [], options: {} } });
      expect(await runForUser(job)).toEqual({ ok: false, error: "exam" });
      expect(request).toHaveBeenCalledTimes(calls);
      expect(await used()).toBe(10);
    } finally {
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai/index");
    }
  });

  it("calls a person paid for don't use up the platform's daily budget", { timeout: 60_000 }, async () => {
    vi.resetModules();
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    let cap = 0;
    vi.doMock("@/lib/settings", async (orig) => ({ ...(await orig<typeof import("@/lib/settings")>()), setting: async () => cap }));
    const { completeJson, logAiCalls } = await import("@/lib/ai");
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq, gt } = await import("drizzle-orm");
    const model = `itest-payer-${Date.now()}`;
    const call = { provider: "mock", model, ok: true, status: null, error: null, latencyMs: 1, restUntil: null };
    const ask = () => completeJson({ system: "s", user: "u", feature: "quizmaker" }).then(() => "", (e: Error) => e.message);
    try {
      // Room for two more platform calls today.
      cap = (await db.$count(s.aiCalls, and(eq(s.aiCalls.feature, "quizmaker"), eq(s.aiCalls.payer, "platform"), gt(s.aiCalls.createdAt, new Date(Date.now() - 86_400_000))))) + 2;
      await logAiCalls("quizmaker", [call, call, call], { payer: "user" });
      // Past the budget check: it stops only because no provider is set here.
      expect(await ask()).toContain("No AI provider");
      await logAiCalls("quizmaker", [call, call]);
      expect(await ask()).toContain("budget");
    } finally {
      await db.delete(s.aiCalls).where(eq(s.aiCalls.model, model));
      vi.doUnmock("@/lib/settings");
    }
  });
});
