import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const run = process.env.ITEST === "1";

/** The whole site is never "busy" because others used the AI; the owner's own monthly limit is the only stop. */
describe.skipIf(!run)("site-wide AI limits", () => {
  const TAG = "budget-test-model";
  const load = async () => {
    vi.resetModules();
    const [ai, { db }, schema, orm] = await Promise.all([import("./index"), import("@/lib/db"), import("@/lib/db/schema"), import("drizzle-orm")]);
    return { ai, db, ...schema, ...orm };
  };
  const clean = async () => {
    const { db, aiCalls, siteSettings, eq } = await load();
    await db.delete(aiCalls).where(eq(aiCalls.model, TAG));
    await db.delete(siteSettings).where(eq(siteSettings.key, "ai.monthUsd"));
  };
  beforeEach(async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubEnv("AI_PROVIDERS", "gemini");
    vi.stubGlobal("fetch", async () => Response.json({ modelVersion: TAG, candidates: [{ content: { parts: [{ text: "{}" }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 7 } }));
    await clean();
  });
  afterAll(clean);
  const ask = { system: "s", user: "u" };

  it("a thousand calls today stop nobody", async () => {
    const { ai, db, aiCalls } = await load();
    await db.insert(aiCalls).values(Array.from({ length: 1000 }, (_, i) => ({ feature: ["tutor", "pdf", "support", "qgen"][i % 4], provider: "gemini", model: TAG, ok: true })));
    for (const feature of ["tutor", "pdf", "support", "qgen", "grading"]) expect((await ai.completeJson({ ...ask, feature })).outputTokens).toBe(12);
  });

  it("the monthly limit pauses the tools when it is on, never marking", async () => {
    const { ai, db, aiCalls, siteSettings } = await load();
    await db.insert(siteSettings).values({ key: "ai.monthUsd", value: 5 });
    await db.insert(aiCalls).values({ feature: "tutor", provider: "gemini", model: TAG, ok: true, inputTokens: 20_000_000 });
    await expect(ai.completeJson({ ...ask, feature: "tutor" })).rejects.toBeInstanceOf(ai.AiBudgetError);
    expect((await ai.completeJson({ ...ask, feature: "grading" })).model).toBe(TAG);
  });
});
