import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/* The question bank by meaning on a real Postgres with pgvector, with the model pretended. */
const h = vi.hoisted(() => ({ asked: [] as string[] }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai", () => ({
  // Who made HTML, flowcharts, everything else: three directions, each text a little apart.
  embed: async (texts: string[]) => {
    h.asked.push(...texts);
    return texts.map((t) => {
      const v = new Array<number>(1024).fill(0);
      v[/HTML/.test(t) ? 0 : /ফ্লোচার্ট/.test(t) ? 1 : 2] = 1;
      v[10] = (t.length % 9) / 100;
      return v;
    });
  },
}));

describe.runIf(process.env.ITEST)("questions by meaning (Postgres with pgvector)", { timeout: 60_000 }, () => {
  const tag = `itest-qm-${Date.now()}`;
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let q: typeof import("./questions");
  let ready = false;
  let subject = "";
  let level = "";
  const id: Record<string, string> = {};
  const add = async (key: string, stem: string, options: string[], o: object = {}) => {
    const [row] = await db.insert(s.questions).values({ type: "mcq_single", stem: `${tag} ${stem}`, status: "active", language: "bn", subjectId: subject, levelId: level, ...o }).returning({ id: s.questions.id });
    id[key] = row!.id;
    await db.insert(s.questionOptions).values(options.map((text, i) => ({ questionId: row!.id, text, isCorrect: i === 0, sort: i })));
  };
  const key = (x: string) => Object.entries(id).find(([, v]) => v === x)?.[0];

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    q = await import("./questions");
    ready = await (await import("./index")).meaningReady();
    if (!ready) return;
    level = (await db.insert(s.levels).values({ slug: tag, nameBn: tag, nameEn: tag }).returning({ id: s.levels.id }))[0]!.id;
    subject = (await db.insert(s.subjects).values({ levelId: level, slug: tag, nameBn: tag, nameEn: tag }).returning({ id: s.subjects.id }))[0]!.id;
    await add("a", "HTML-এর উদ্ভাবক কে?", ["টিম বার্নার্স-লি", "বিল গেটস"]);
    await add("b", "HTML এর উদ্ভাবক হলেন কোন বিজ্ঞানী", ["টিম বার্নার্স লি", "স্টিভ জবস"]);
    await add("other", "HTML-এর সর্বশেষ সংস্করণ কোনটি?", ["৫", "৪"]);
    await add("draft", "HTML কে তৈরি করেন?", ["টিম বার্নার্স-লি", "কেউ না"], { status: "draft" });
    await add("flow", "ফ্লোচার্টে সিদ্ধান্তের প্রতীক কোনটি?", ["রম্বস", "বৃত্ত"]);
    await q.syncQuestions(20_000);
  });
  beforeEach((t) => {
    if (!ready) t.skip();
    h.asked = [];
  });
  afterAll(async () => {
    if (!subject) return;
    await db.delete(s.questions).where(inArray(s.questions.id, Object.values(id)));
    await db.delete(s.subjects).where(eq(s.subjects.id, subject));
    await db.delete(s.levels).where(eq(s.levels.id, level));
  });

  it("asks for the same words once, and again only when they change", async () => {
    const mine = () => h.asked.filter((t) => t.includes(tag));
    await q.syncQuestions(20_000);
    expect(mine()).toHaveLength(0);
    await db.update(s.questions).set({ updatedAt: new Date(Date.now() + 1000) }).where(eq(s.questions.id, id.a!));
    await q.syncQuestions(20_000);
    expect(mine()).toHaveLength(0);
    await db.update(s.questions).set({ stem: `${tag} HTML-এর জনক কে?`, updatedAt: new Date(Date.now() + 2000) }).where(eq(s.questions.id, id.a!));
    await q.syncQuestions(20_000);
    expect(mine()).toHaveLength(1);
  });

  it("finds more like one: nearest first, only active ones, never itself", async () => {
    const near = (await q.questionsLike(id.a!)).map(key);
    expect(near.slice(0, 2).sort()).toEqual(["b", "other"]);
    expect(near).not.toContain("a");
    expect(near).not.toContain("draft");
  });

  it("calls two questions the same only when the right answer is too", async () => {
    const same = await q.sameQuestions({ stem: `${tag} HTML কার তৈরি`, options: ["টিম বার্নার্স-লি", "অন্য কেউ"], right: ["টিম বার্নার্স-লি"], subjectId: subject });
    expect(same.map((x) => key(x.id)).sort()).toEqual(["a", "b", "draft"]);
    expect(await q.sameQuestions({ stem: `${tag} HTML কার তৈরি`, options: [], right: ["i ও ii"], subjectId: subject })).toEqual([]);
    const pairs = (await q.samePairs(5000)).filter((p) => p.a_stem.includes(tag)).map((p) => [key(p.a), key(p.b)].sort().join("-")).sort();
    expect(pairs).toEqual(["a-b", "a-draft", "b-draft"]);
  });

  it("practice gives the nearest ones first and fills up from the chapter", async () => {
    const [u] = await db.insert(s.users).values({ id: tag, name: "itest", email: `${tag}@example.com`, emailVerified: true }).returning({ id: s.users.id });
    try {
      const { drawPractice } = await import("@/lib/exam/practice");
      const { PracticeRequest } = await import("@/lib/exam/custom-input");
      const got = await drawPractice(u!.id, PracticeRequest.parse({ mode: "learn", levelId: level, subjectIds: [subject], count: 3, locale: "bn", like: id.a }));
      expect(got.map((x) => key(x.id))).toHaveLength(3);
      expect(got.slice(0, 2).map((x) => key(x.id)).sort()).toEqual(["b", "other"]);
      expect(got.some((x) => x.id === id.a)).toBe(false);
    } finally {
      await db.delete(s.users).where(eq(s.users.id, u!.id));
    }
  });

  it("a deleted question takes its numbers with it", async () => {
    await db.delete(s.questions).where(eq(s.questions.id, id.flow!));
    expect((await db.execute(sql`select 1 from question_vectors where question_id = ${id.flow!}`)).length).toBe(0);
  });
});
