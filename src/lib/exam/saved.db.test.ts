import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("own practice and saved questions (local Postgres)", () => {
  it("counts and draws the same questions; saved ones move, revise and come back from the Trash; sets are kept", { timeout: 90_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq, inArray, sql } = await import("drizzle-orm");
    const C = await import("./custom");
    const S = await import("./saved");
    const { PracticeRequest, PracticeSetup } = await import("./custom-input");
    const { memberTrash, restoreMember, purgeMember } = await import("@/lib/trash/member");
    const id = `itest-saved-${Date.now()}`;
    const other = `${id}-b`;
    const ask = (o: object) => PracticeRequest.parse({ count: 5, locale: "bn", ...o });
    await db.insert(s.users).values([id, other].map((u) => ({ id: u, name: "Saved test", email: `${u}@example.invalid`, emailVerified: true })));
    let examId: string | undefined;
    const made: string[] = [];
    try {
      const rows = await C.customQuizOptions("bn", id);
      const top = [...rows].filter((r) => !["creative", "written"].includes(r.type) && r.n >= 8).sort((a, b) => b.n - a.n)[0];
      expect(top.unseen).toBe(top.n);
      const pick = await C.pickQuestions(id, ask({ levelId: top.levelId, subjectIds: [top.subjectId], types: [top.type], difficulties: [top.difficulty] }));
      expect(pick).toHaveLength(5);
      const ids = pick.map((q) => q.id);

      // Two written questions with AI-marked parts, counted with their most parts.
      const [par] = await db.insert(s.questions).values({ type: "creative", stem: `${id} উদ্দীপক`, marks: 10, language: "bn", status: "active", evaluation: "ai", levelId: top.levelId, subjectId: top.subjectId, createdBy: id }).returning({ id: s.questions.id });
      made.push(par.id);
      const parts = await db.insert(s.questions).values([1, 2].map((k) => ({ type: "written" as const, stem: `${id} অংশ ${k}`, marks: 5, language: "bn" as const, status: "active" as const, evaluation: "ai" as const, parentId: par.id, partLabel: String(k), createdBy: id }))).returning({ id: s.questions.id });
      made.push(...parts.map((p) => p.id));
      const long = (await C.customQuizOptions("bn", id)).filter((r) => r.type === "creative" && r.subjectId === top.subjectId && r.levelId === top.levelId);
      expect(Math.max(...long.map((r) => r.parts))).toBeGreaterThanOrEqual(2);
      expect((await C.pickQuestions(id, ask({ levelId: top.levelId, subjectIds: [top.subjectId] }))).some((q) => q.id === par.id)).toBe(false);

      // Two parts answered, one wrong: the whole question is once seen and once a mistake, not twice.
      const [exam] = await db.insert(s.exams).values({ slug: id, title: "t", mode: "practice", status: "open", locale: "bn", durationMinutes: 10, custom: true, createdBy: id }).returning({ id: s.exams.id });
      examId = exam.id;
      const [att] = await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, status: "graded", expiresAt: new Date(), submittedAt: new Date(), layout: { questions: [], options: {} } }).returning({ id: s.examAttempts.id });
      await db.insert(s.attemptAnswers).values(parts.map((p, k) => ({ attemptId: att.id, questionId: p.id, status: "graded" as const, score: k * 5, maxScore: 5 })));
      const seen = (await C.customQuizOptions("bn", id)).filter((r) => r.type === "creative" && r.subjectId === top.subjectId && r.levelId === top.levelId);
      const total = (k: "n" | "unseen" | "mistakes", list = seen) => list.reduce((x, r) => x + r[k], 0);
      expect([total("n"), total("n") - total("unseen"), total("mistakes")]).toEqual([total("n", long), 1, 1]);
      expect(await C.pickQuestions(id, ask({ source: "mistakes" }), true)).toEqual([{ id: par.id }]);

      // Chosen ones: only what they saved.
      for (const q of ids.slice(0, 3)) await S.saveQuestion(id, q);
      expect((await C.pickQuestions(id, ask({ questionIds: ids }))).map((q) => q.id).sort()).toEqual(ids.slice(0, 3).sort());
      expect(await C.pickQuestions(other, ask({ questionIds: ids }))).toEqual([]);

      // Collections, notes, revision; nobody else's folder.
      const f = (await S.addFolder(id, "রাতের পড়া"))!;
      expect(await S.putInFolder(other, ids, f.id)).toBe(false);
      expect(await S.putInFolder(id, [ids[0]], f.id)).toBe(true);
      await S.noteOn(id, ids[0], "মনে রাখো");
      let list = await S.savedQuestions(id);
      expect(list).toHaveLength(3);
      expect(list.find((q) => q.id === ids[0])).toMatchObject({ note: "মনে রাখো", folder_id: f.id, wrong: false, again: false, mastered: false });
      expect((await S.reviseNow(id, ids)).sort()).toEqual(ids.slice(0, 3).sort());
      await db.update(s.reviewCards).set({ box: 6, reps: 4 }).where(and(eq(s.reviewCards.userId, id), eq(s.reviewCards.questionId, ids[0])));
      expect((await S.savedQuestions(id)).find((q) => q.id === ids[0])).toMatchObject({ again: true, mastered: true });
      expect(await S.deleteFolder(other, f.id)).toBe(false);
      expect(await S.deleteFolder(id, f.id)).toBe(true);
      expect(await S.savedQuestions(id)).toHaveLength(3);

      // Off the list, in the Trash with its note, and back; erased for good only there.
      expect(await S.trashSaved(other, ids)).toBe(0);
      expect(await S.trashSaved(id, [ids[0], ids[1]])).toBe(2);
      list = await S.savedQuestions(id);
      expect(list.map((q) => q.id)).toEqual([ids[2]]);
      expect(await C.pickQuestions(id, ask({ questionIds: [ids[0]] }))).toEqual([]);
      expect((await memberTrash(id)).filter((x) => x.kind === "question").map((x) => x.id).sort()).toEqual([ids[0], ids[1]].sort());
      expect(await restoreMember(other, "question", ids[0])).toBe(false);
      expect(await restoreMember(id, "question", ids[0])).toBe(true);
      expect((await S.savedQuestions(id)).find((q) => q.id === ids[0])?.note).toBe("মনে রাখো");
      expect(await purgeMember(id, "question", ids[2])).toBe(false);
      expect(await purgeMember(id, "question", ids[1])).toBe(true);

      // One "last", any number of named ones.
      const setup = PracticeSetup.parse({ count: 10, subjectIds: [top.subjectId] });
      await S.rememberPractice(id, setup);
      await S.rememberPractice(id, { ...setup, count: 20 });
      const kept = (await S.keepSet(id, "শুক্রবার", setup))!;
      expect((await S.practiceSetsOf(id)).map((x) => [x.name, x.setup.count])).toEqual([[null, 20], ["শুক্রবার", 10]]);
      expect(await S.trashSet(other, kept.id)).toBe(false);
      expect(await S.trashSet(id, kept.id)).toBe(true);
      expect(await S.practiceSetsOf(id)).toHaveLength(1);
      expect(await restoreMember(id, "practiceSet", kept.id)).toBe(true);
      expect(await S.practiceSetsOf(id)).toHaveLength(2);
      expect(await db.select({ n: sql<number>`count(*)::int` }).from(s.practiceSets).where(eq(s.practiceSets.userId, id))).toEqual([{ n: 2 }]);
    } finally {
      if (examId) await db.delete(s.exams).where(eq(s.exams.id, examId));
      if (made.length) await db.delete(s.questions).where(inArray(s.questions.id, made.slice(1)));
      if (made.length) await db.delete(s.questions).where(eq(s.questions.id, made[0]));
      await db.delete(s.users).where(inArray(s.users.id, [id, other]));
    }
  });
});
