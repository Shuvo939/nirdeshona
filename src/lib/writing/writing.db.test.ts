import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("written-answer checking (local Postgres, AI mocked)", () => {
  it("gives feedback, charges for it and stops when the credits are used up", { timeout: 60_000 }, async () => {
    const SET = { checks: [{ part: 0, text: "রিজার্ভের কথা", marks: 2, partialWhen: "", accept: [], reject: [] }, { part: 0, text: "কর্মসংস্থান", marks: 2, partialWhen: "", accept: [], reject: [] }, ...Array.from({ length: 3 }, (_, i) => ({ part: 0, text: `উদাহরণ ${i + 1}`, marks: 2, partialWhen: "", accept: [], reject: [] }))], sample: "প্রবাসী আয় দেশের রিজার্ভ বাড়ায় এবং কর্মসংস্থান তৈরি করে" };
    const judge = (evidence: string) => ({ verdict: "ভালো শুরু হয়েছে", strengths: ["তথ্য আছে"], improve: ["উদাহরণ দিন"], mistakes: ["no_example"], checks: [{ id: "p1a", verdict: "met", evidence, reason: "" }, ...["b", "c", "d", "e"].map((x) => ({ id: `p1${x}`, verdict: "not_met", evidence: "", reason: "এটি লিখুন" }))] });
    let evidence = "বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়";
    const made: string[] = [];
    const ai = vi.fn(async (r: { user: string; system: string; feature?: string }) => {
      if (r.feature === "writing-checks") made.push(r.user);
      return { provider: "mock", model: "m", text: JSON.stringify(r.feature === "writing-checks" ? SET : judge(evidence)), latencyMs: 1, attempts: [] };
    });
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
      expect(r.ok && [r.feedback.score, r.feedback.marks, r.feedback.sample === SET.sample]).toEqual([2, 10, true]);
      // The checks were made without the answer, and only once.
      expect(made).toHaveLength(1);
      expect(made[0]).not.toContain("রিজার্ভ");
      // In the history, and an improved try compares with it.
      const { getRun, listRuns, trashRuns, sharedRun, shareRun } = await import("@/lib/study/runs");
      const first = r.ok ? r.runId! : "";
      expect((await getRun(id, first, "writing"))?.result.score).toBe(2);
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
      const sent = ai.mock.calls[1][0];
      expect(sent.user).not.toContain("01711223344");
      expect(sent.system).toContain("BCS written exam");
      // Proof that isn't in the answer: nothing shown, nothing paid.
      evidence = "এই কথা উত্তরের কোথাও লেখা নেই";
      expect((await checkWriting(id, input)).ok).toBe(false);
      evidence = "বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়";
      for (let i = 1; i < uses; i++) expect((await checkWriting(id, input)).ok).toBe(true);
      expect(await checkWriting(id, input)).toEqual({ ok: false, error: "quota" });
      expect(made).toHaveLength(1);
      expect((await writingProgress(id)).mistakes).toEqual([{ key: "no_example", n: uses }]);
    } finally {
      await db.delete(s.writingChecks).where(eq(s.writingChecks.model, "m"));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });

  it("one's own AI works from the same checks; without them, or untested, it gives no marks", { timeout: 60_000 }, async () => {
    vi.resetModules();
    const SET = { checks: [1, 1].map((marks, i) => ({ part: 0, text: `শর্ত ${i + 1}`, marks, partialWhen: "", accept: [], reject: [] })), sample: "রক্ত সারা দেহে অক্সিজেন ও খাদ্য পৌঁছে দেয়" };
    const state = { may: true, down: false, calls: 0, limit: 30 };
    vi.doMock("@/lib/ai", async (orig) => ({
      ...(await orig<typeof import("@/lib/ai")>()),
      configuredProviders: () => ["mock"],
      completeJson: async () => {
        state.calls++;
        if (state.down) throw new Error("down");
        await new Promise((r) => setTimeout(r, 50));
        // Another set each time: only the first may count.
        return { provider: "mock", model: "m-own", text: JSON.stringify({ ...SET, checks: SET.checks.map((k) => ({ ...k, text: `${k.text} ${state.calls}` })) }), latencyMs: 1 };
      },
    }));
    vi.doMock("@/lib/ai/markers", () => ({ mayMark: async () => state.may }));
    vi.doMock("@/lib/settings", async (orig) => {
      const real = await orig<typeof import("@/lib/settings")>();
      return { ...real, setting: async (k: string) => (k === "free.checks" ? state.limit : real.setting(k as never)) };
    });
    // Their own AI, always answering: everything is met.
    vi.doMock("@/lib/ai/run", () => ({
      runForUser: async (job: { request: (o: { own: boolean }) => Promise<{ user: string }>; parse: (t: string) => unknown }) => {
        const { user } = await job.request({ own: true });
        const ids = [...user.matchAll(/^\[(\w+)\]/gm)].map((m) => m[1]);
        const value = job.parse(JSON.stringify({ checks: ids.map((id) => ({ id, verdict: "met", evidence: "রক্ত অক্সিজেন বহন করে", reason: "" })), verdict: "খুব ভালো হয়েছে উত্তরটা", strengths: [], improve: [], mistakes: [] }));
        return value ? { ok: true, value, remaining: null, source: "user", provider: "groq", model: "x", receipt: "" } : { ok: false, error: "invalid" };
      },
    }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { checkWriting } = await import("./index");
    const tag = `itest-writing-own-${Date.now()}`;
    const people = [`${tag}-a`, `${tag}-b`];
    await db.insert(s.users).values(people.map((id) => ({ id, name: "Own", email: `${id}@example.invalid`, emailVerified: true })));
    const ask = async (who: number, question: string) => {
      const r = await checkWriting(people[who], { question: `${question} ${tag}`, parts: [{ label: "", answer: "রক্ত অক্সিজেন বহন করে সারা দেহে", marks: 2 }], level: "ssc", lang: "bn" });
      if (!r.ok) throw new Error(r.error);
      return r.feedback;
    };
    try {
      const [a, b] = await Promise.all([ask(0, "রক্তের কাজ কী?"), ask(1, "রক্তের কাজ কী?")]);
      expect([a.score, a.marks, b.score]).toEqual([2, 2, 2]);
      const again = await ask(1, "রক্তের কাজ  কী?");
      expect(again.criteria).toEqual(a.criteria.map((c, i) => ({ ...c, name: again.criteria[i].name })));
      // Whoever came second has the first one's checks from then on.
      expect((await ask(0, "রক্তের কাজ কী?")).criteria).toEqual(again.criteria);

      state.may = false;
      expect(await ask(0, "রক্তের কাজ কী?")).toMatchObject({ unmarked: true, score: 0, marks: 0 });
      state.may = true;

      // Today's number used up: a kept question still has marks, a new one only an opinion.
      state.limit = 1;
      const before = state.calls;
      expect(await ask(0, "নতুন প্রশ্ন এক")).toMatchObject({ unmarked: true, noChecks: true });
      expect(state.calls).toBe(before);
      expect((await ask(0, "রক্তের কাজ কী?")).marks).toBe(2);
      // Ours not answering doesn't stop theirs.
      state.limit = 30;
      state.down = true;
      expect(await ask(1, "নতুন প্রশ্ন দুই")).toMatchObject({ unmarked: true, noChecks: true });
    } finally {
      const { inArray } = await import("drizzle-orm");
      await db.delete(s.writingChecks).where(eq(s.writingChecks.model, "m-own"));
      await db.delete(s.aiFreeUse).where(inArray(s.aiFreeUse.who, people.map((p) => `u:${p}`)));
      await db.delete(s.users).where(inArray(s.users.id, people));
      for (const m of ["@/lib/ai", "@/lib/ai/markers", "@/lib/ai/run", "@/lib/settings"]) vi.doUnmock(m);
    }
  });
});
