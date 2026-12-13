import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("written-answer checking (local Postgres, AI mocked)", () => {
  it("gives feedback, counts it and stops at the monthly quota", { timeout: 60_000 }, async () => {
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: '{"score": 6.4, "verdict": "ভালো শুরু", "strengths": ["তথ্য"], "improve": ["উদাহরণ দিন"], "points": ["সংজ্ঞা"]}', latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { checkWriting } = await import("./index");
    const { FEATURES } = await import("@/lib/plans");
    const id = `itest-writing-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Writing test", email: `${id}@example.invalid`, emailVerified: true });
    const answer = "প্রবাসী আয় বাংলাদেশের অর্থনীতির একটি গুরুত্বপূর্ণ খাত। এটি বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়, গ্রামীণ পরিবারের আয় বাড়ায় এবং দারিদ্র্য কমাতে সাহায্য করে। আমার ফোন 01711223344।";
    const input = { question: "প্রবাসী আয়ের ভূমিকা আলোচনা করুন", answer, marks: 10, level: "bcs", lang: "bn" as const };
    try {
      expect(await checkWriting(id, { ...input, answer: "খুব ছোট উত্তর" })).toEqual({ ok: false, error: "too_short" });
      const r = await checkWriting(id, input);
      expect(r.ok && r.score).toBe(6.5);
      expect(r.ok && r.remaining).toBe(FEATURES["ai.writing"].free! - 1);
      const sent = (ai.mock.calls[0] as unknown as [{ user: string; system: string }])[0];
      expect(sent.user).not.toContain("01711223344");
      expect(sent.system).toContain("BCS written exam");
      for (let i = 1; i < FEATURES["ai.writing"].free!; i++) expect((await checkWriting(id, input)).ok).toBe(true);
      expect(await checkWriting(id, input)).toEqual({ ok: false, error: "quota" });
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.writing")));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
