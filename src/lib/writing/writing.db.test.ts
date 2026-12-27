import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("written-answer checking (local Postgres, AI mocked)", () => {
  it("gives feedback, charges for it and stops when the credits are used up", { timeout: 60_000 }, async () => {
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: JSON.stringify({ verdict: "ভালো শুরু", strengths: ["তথ্য"], improve: ["উদাহরণ দিন"], mistakes: ["no_example"], sample: "নমুনা", criteria: [{ part: 0, name: "রিজার্ভ", max: 5, got: 4.4, quote: "বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়", advice: "" }, { part: 0, name: "উদাহরণ", max: 5, got: 2, quote: "এই কথা উত্তরে নেই", advice: "তথ্য দিন" }] }), latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { checkWriting, writingProgress } = await import("./index");
    // Free: 100 credits a month.
    const uses = 100 / 5;
    const id = `itest-writing-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Writing test", email: `${id}@example.invalid`, emailVerified: true });
    const answer = "প্রবাসী আয় বাংলাদেশের অর্থনীতির একটি গুরুত্বপূর্ণ খাত। এটি বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়, গ্রামীণ পরিবারের আয় বাড়ায় এবং দারিদ্র্য কমাতে সাহায্য করে। আমার ফোন 01711223344।";
    const input = { question: "প্রবাসী আয়ের ভূমিকা আলোচনা করুন", parts: [{ label: "", answer, marks: 10 }], level: "bcs", lang: "bn" as const };
    try {
      expect(await checkWriting(id, { ...input, parts: [{ label: "", answer: "খুব ছোট উত্তর", marks: 10 }] })).toEqual({ ok: false, error: "too_short" });
      const r = await checkWriting(id, input);
      expect(r.ok && r.feedback.score).toBe(6.5);
      // A quote that isn't in the answer is never shown as proof.
      expect(r.ok && r.feedback.criteria.map((c) => !!c.quote)).toEqual([true, false]);
      // In the history, and an improved try compares with it.
      const { getRun, listRuns, trashRuns, sharedRun, shareRun } = await import("@/lib/study/runs");
      const first = r.ok ? r.runId! : "";
      expect((await getRun(id, first, "writing"))?.result.score).toBe(6.5);
      expect(await getRun("someone-else", first, "writing")).toBeNull();
      // The phone number in it is pointed out first; asked again, it is their decision.
      expect((await shareRun({ id, staff: false }, first, true, "bn")).ok).toBe(false);
      const s1 = await shareRun({ id, staff: false }, first, true, "bn");
      const key = s1.ok ? s1.key! : "";
      expect((await sharedRun(key))?.title).toContain("প্রবাসী");
      expect(await trashRuns("someone-else", [first])).toBe(0);
      expect(await trashRuns(id, [first])).toBe(1);
      expect(await sharedRun(key)).toBeNull();
      expect(await listRuns(id, {})).toHaveLength(0);
      const { memberTrash, restoreMember } = await import("@/lib/trash/member");
      expect((await memberTrash(id)).map((x) => x.kind)).toEqual(["toolRun"]);
      expect(await restoreMember(id, "toolRun", first)).toBe(true);
      expect(await listRuns(id, { q: "প্রবাসী", tool: "writing" })).toHaveLength(1);
      expect(r.ok && r.remaining).toBe(95);
      const sent = (ai.mock.calls[0] as unknown as [{ user: string; system: string }])[0];
      expect(sent.user).not.toContain("01711223344");
      expect(sent.system).toContain("BCS written exam");
      for (let i = 1; i < uses; i++) expect((await checkWriting(id, input)).ok).toBe(true);
      expect(await checkWriting(id, input)).toEqual({ ok: false, error: "quota" });
      expect((await writingProgress(id)).mistakes).toEqual([{ key: "no_example", n: uses }]);
    } finally {
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});
