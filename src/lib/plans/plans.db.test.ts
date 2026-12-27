import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("plan limits (local Postgres)", () => {
  it("every Pro plan has the same monthly credits, and its own custom-quiz limit", { timeout: 60_000 }, async () => {
    const { listPlans, planLimits } = await import("./index");
    const all = await listPlans();
    const pro = all.filter((p) => p.slug.startsWith("pro-"));
    expect(pro.length).toBeGreaterThan(0);
    expect(new Set(pro.map((p) => `${p.credits}/${p.trialCredits}`)).size).toBe(1);
    expect(pro[0].credits).toBeGreaterThan(all.find((p) => p.slug === "free")!.credits);
    for (const p of pro) expect(await planLimits(p.id), p.slug).toMatchObject({ "exam.custom": null });
  });
});
