import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

// The providers are faked: the generator returns the drafts below, the verifier answers per question.
const tag = `itest-${Date.now()}`;
const drafts = [
  // good, medium → verified, agrees → ai_checked
  { type: "mcq_single", stem: `${tag} নিউটনের গতির প্রথম সূত্র কোন ধর্মের কথা বলে?`, options: ["জড়তা", "ভরবেগ", "ত্বরণ", "ঘর্ষণ"], correct: 0, explanation: "প্রথম সূত্র জড়তার সূত্র।", difficulty: "medium" },
  // computed, recompute matches; verifier disagrees → review
  { type: "mcq_single", stem: `${tag} একটি বস্তু ৫ মি/সে বেগে ৪ সেকেন্ডে কত দূরত্ব অতিক্রম করে?`, options: ["২০ মি", "৯ মি", "১ মি", "১২ মি"], correct: 0, explanation: "দূরত্ব = বেগ × সময় = ২০ মি।", difficulty: "hard", calc: "5 * 4" },
  // computed but the stated answer is wrong → dropped (answer_mismatch)
  { type: "mcq_single", stem: `${tag} ১২ কে ৩ দিয়ে ভাগ করলে ভাগফল কত হয় তা নির্ণয় করো।`, options: ["৫", "৪", "৩", "৬"], correct: 0, explanation: "১২ ÷ ৩ = ৪।", difficulty: "medium", calc: "12 / 3" },
  // trap option → dropped
  { type: "mcq_single", stem: `${tag} নিচের কোনটি স্কেলার রাশি হিসেবে পরিচিত?`, options: ["দ্রুতি", "বেগ", "সরণ", "উপরের সবগুলো"], correct: 0, explanation: "দ্রুতির দিক নেই।", difficulty: "medium" },
  // exact copy of the first → duplicate
  { type: "mcq_single", stem: `${tag} নিউটনের গতির প্রথম সূত্র কোন ধর্মের কথা বলে?`, options: ["ভরবেগ", "জড়তা", "ঘর্ষণ", "ত্বরণ"], correct: 1, explanation: "প্রথম সূত্র জড়তার সূত্র।", difficulty: "easy" },
];
const calls: { feature?: string; only?: string[] }[] = [];
vi.mock("@/lib/ai", () => ({
  AiBudgetError: class extends Error {},
  configuredProviders: () => ["gemini", "deepseek"],
  completeJson: async (req: { system: string; user: string; feature?: string }, only?: string[]) => {
    calls.push({ feature: req.feature, only });
    const verify = req.system.includes("Solve each question");
    const attempt = { provider: verify ? "deepseek" : "gemini", model: verify ? "deepseek-chat" : "gemini-flash-lite-latest", ok: true, status: null, error: null, latencyMs: 1, inputTokens: 1000, outputTokens: 500, restUntil: null };
    if (!verify) return { provider: "gemini", model: attempt.model, text: JSON.stringify({ questions: drafts }), latencyMs: 1, attempts: [attempt] };
    // The verifier sees only the questions it is sent: agree on the first, disagree on the second.
    const ns = [...req.user.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
    const answers = ns.map((n) => ({ n, answer: n === 1 ? 0 : 2, confidence: 0.9, issues: [] }));
    return { provider: "deepseek", model: attempt.model, text: "```json\n" + JSON.stringify({ answers }) + "\n```", latencyMs: 1, attempts: [attempt] };
  },
}));

describe.runIf(process.env.ITEST)("AI question factory (local Postgres, fake providers)", () => {
  it("checks, dedupes, verifies and saves a batch without publishing anything", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const q = await import("./index");
    const [sub] = await db.select({ id: s.subjects.id, levelId: s.subjects.levelId }).from(s.subjects).limit(1);
    const [job] = await db
      .insert(s.qgenJobs)
      .values({ levelId: sub.levelId, subjectId: sub.id, types: ["mcq_single"], count: 5, mix: { easy: 0, medium: 60, hard: 40 }, language: "bn", promptVersion: "qgen-v1" })
      .returning({ id: s.qgenJobs.id });
    try {
      const r = await q.processQgenJob(job.id, false);
      expect(r).toBe("more"); // 2 of 5 saved: another batch would follow
      const [j] = await db.select().from(s.qgenJobs).where(eq(s.qgenJobs.id, job.id));
      expect(j).toMatchObject({ status: "running", asked: 5, made: 2, aiChecked: 1, toReview: 1, dropped: 2, duplicates: 1, calls: 2 });
      expect(j.dropReasons).toEqual({ answer_mismatch: 1, all_none_of_the_above: 1 });
      expect(j.costUsd).toBeGreaterThan(0);
      // The verifier ran on another provider than the generator.
      expect(calls[1].only).toEqual(["deepseek"]);

      const rows = await db
        .select({ id: s.questions.id, status: s.questions.status, stem: s.questions.stem, hash: s.questions.textHash, verdict: s.questionAiMeta.verdict, notes: s.questionAiMeta.notes, checks: s.questionAiMeta.checks })
        .from(s.questionAiMeta)
        .innerJoin(s.questions, eq(s.questions.id, s.questionAiMeta.questionId))
        .where(eq(s.questionAiMeta.jobId, job.id));
      const first = rows.find((x) => x.stem.includes("নিউটনের"))!;
      const second = rows.find((x) => x.stem.includes("৫ মি/সে"))!;
      expect(first).toMatchObject({ status: "ai_checked", verdict: "agree" });
      expect(second).toMatchObject({ status: "review", verdict: "disagree" });
      expect(second.notes).toContain("১ মি");
      expect(second.checks).toContain("answer_recomputed");
      expect(first.hash).toBeTruthy();
      expect(rows.every((x) => x.status !== "active")).toBe(true);
      const opts = await db.select().from(s.questionOptions).where(eq(s.questionOptions.questionId, first.id));
      expect(opts.filter((o) => o.isCorrect).map((o) => o.text)).toEqual(["জড়তা"]);
      const src = await db.select().from(s.questionSources).where(eq(s.questionSources.questionId, first.id));
      expect(src[0]).toMatchObject({ kind: "ai", authority: "gemini" });

      // Stop, then resume.
      expect(await q.stopJob(job.id)).toBe(true);
      expect(await q.processQgenJob(job.id, false)).toBe("skipped");

      const report = await q.pilotReport();
      expect(report.saved).toBeGreaterThanOrEqual(2);
    } finally {
      const made = await db.select({ id: s.questionAiMeta.questionId }).from(s.questionAiMeta).where(eq(s.questionAiMeta.jobId, job.id));
      if (made.length) await db.delete(s.questions).where(inArray(s.questions.id, made.map((m) => m.id)));
      await db.delete(s.qgenJobs).where(eq(s.qgenJobs.id, job.id));
    }
  }, 120_000);
});
