import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("plan limits (local Postgres)", () => {
  it("Pro plans carry their own limit for every live AI feature", { timeout: 60_000 }, async () => {
    const { FEATURE_KEYS, FEATURES, listPlans, planLimits } = await import("./index");
    const pro = (await listPlans()).filter((p) => p.slug.startsWith("pro-"));
    expect(pro.length).toBeGreaterThan(0);
    for (const p of pro) {
      const have = new Set(p.features.map((f) => f.feature));
      expect(FEATURE_KEYS.filter((k) => k.startsWith("ai.") && FEATURES[k].live && !have.has(k)), p.slug).toEqual([]);
      expect(await planLimits(p.id)).toMatchObject({ "ai.quizmaker": 60, "ai.coach": 20 });
    }
  });
});
