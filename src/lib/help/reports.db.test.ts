import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const told: { to: string; title: string; href?: string | null; body?: string | null }[] = [];
vi.mock("@/lib/community/notify", () => ({ notify: async (to: string, n: { title: string; href?: string | null; body?: string | null }) => void told.push({ to, ...n }) }));

// Letters only: long numbers are taken out of what is kept.
const tag = `zqx${Date.now().toString().replace(/\d/g, (d) => "abcdefghij"[Number(d)]!)}`;

describe.runIf(process.env.ITEST)("ratings and reports on Disha (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let r: typeof import("./reports");
  let replies: typeof import("./replies");
  let l: typeof import("./learned");
  let agent: typeof import("./agent");
  let credits: typeof import("@/lib/credits");
  const people: string[] = [];

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    r = await import("./reports");
    replies = await import("./replies");
    l = await import("./learned");
    agent = await import("./agent");
    credits = await import("@/lib/credits");
  });
  afterAll(async () => {
    await db.delete(s.dishaReports).where(like(s.dishaReports.question, `%${tag}%`));
    await db.delete(s.dishaReplies).where(like(s.dishaReplies.query, `%${tag}%`));
    await db.delete(s.dishaTests).where(like(s.dishaTests.question, `%${tag}%`));
    await db.delete(s.sathiAnswers).where(like(s.sathiAnswers.question, `%${tag}%`));
    await db.delete(s.users).where(inArray(s.users.id, people));
  });
  const person = async (name = "Reader") => {
    const id = `itest-${tag}-${people.length}`;
    people.push(id);
    await db.insert(s.users).values({ id, name, email: `${id}@example.test` });
    return { id, name };
  };
  /** An answer Disha gave, counted. */
  const given = async (question: string, source: "ai" | "learned" | "kb", sourceId?: string) => {
    const ref = replies.countReply({ lang: "en", source, sourceId, model: "m", version: "v1" }, { question, member: true, ms: 1200, path: "/en/study" });
    await vi.waitFor(async () => expect(await db.select().from(s.dishaReplies).where(eq(s.dishaReplies.id, ref))).toHaveLength(1));
    return ref;
  };
  const ask = (message: string) => agent.agentReply({ message, history: [], uiLocale: "en", viewer: null, dry: true });

  it("report, fix, and the same question gets the new answer, with the credits back and one notification each", async () => {
    const q = `what is the ${tag} theorem`;
    const editor = await person("Editor");
    const [a, b] = [await person("Rafi Khan"), await person()];
    const charge = await credits.takeCredits(a.id, { action: "tutor", key: `run:${tag}` });
    if (!charge.ok) throw new Error("no credits");
    await credits.keepCharge(charge.charge);
    const before = (await credits.creditBalance(a.id)).total;
    const say = (ref: string, extra: object = {}) => ({ ref, locale: "en" as const, reason: "wrong" as const, question: q, answer: `It is wrong, Rafi. Call 01712345678`, ...extra });

    const first = await given(q, "ai");
    const one = await r.reportReply(say(first, { receipt: `run:${tag}`, comment: "my mail is a@b.com" }), a);
    await r.reportReply(say(await given(q, "ai"), { before: [{ role: "user", text: "hello" }] }), b);
    await r.reportReply(say(await given(q, "ai")), null);
    if (!("id" in one)) throw new Error("not kept");
    const [kept] = await db.select().from(s.dishaReports).where(eq(s.dishaReports.id, one.id));
    expect(kept).toMatchObject({ answer: "It is wrong, [name]. Call [phone]", comment: "my mail is [email]", before: null, source: "ai", model: "m" });
    // Three people, one problem.
    const groups = await r.reportGroups({ q: tag, page: 1 });
    expect(groups.rows).toMatchObject([{ n: 3, reasons: ["wrong"], severe: false }]);

    await r.assignReport(one.id, editor.id, editor.id);
    expect(await r.myReports(b.id)).toMatchObject([{ status: "looking" }]);
    told.length = 0;
    const done = await r.fixReport(one.id, { question: q, answers: ["The right answer."], keywords: [], human: false, reply: null, refund: true }, editor.id);
    expect(done?.closed).toBe(3);
    expect(told.map((t) => t.to).sort()).toEqual([a.id, b.id].sort());
    expect(told[0]!.href).toContain("/help?sathi=");
    expect((await credits.creditBalance(a.id)).total).toBe(before + 4);
    expect((await r.reportGroups({ q: tag, status: "fixed", page: 1 })).rows).toMatchObject([{ n: 3 }]);
    // Again: nothing is closed, told or given back twice.
    expect((await r.fixReport(one.id, { question: q, answers: ["The right answer."], keywords: [], human: false, reply: null, refund: true }, editor.id))?.closed).toBe(0);
    expect(told).toHaveLength(2);
    expect((await credits.creditBalance(a.id)).total).toBe(before + 4);
    expect(await ask(q)).toMatchObject({ text: "The right answer.", source: "learned", sourceId: `learned:${done!.answerId}` });
    // From now on it is checked before every change (once, however often it was corrected).
    expect(await db.select().from(s.dishaTests).where(like(s.dishaTests.question, `%${tag}%`))).toMatchObject([{ question: q, expectId: `learned:${done!.answerId}`, as: "guest" }]);
  });

  it("a correction comes before Disha's own knowledge, and can pass the question to a person", async () => {
    const e = await person("Editor");
    const q = `${tag} how do I reset my password`;
    const id = await l.saveLearned(null, { locale: "en", question: q, answers: [], keywords: [], kind: "help", status: "live", first: true, human: true }, e.id);
    expect(await ask(q)).toMatchObject({ handoff: true, sourceId: `learned:${id}` });
    expect((await ask("how do I reset my password")).sourceId).not.toBe(`learned:${id}`);
    // Out of date: not used any more.
    await l.saveLearned(id, { locale: "en", question: q, answers: ["Old."], keywords: [], kind: "help", status: "live", first: true, expiresAt: new Date(Date.now() - 1000) }, e.id);
    expect((await ask(q)).sourceId).not.toBe(`learned:${id}`);
  });

  it("an AI answer two people found unhelpful is hidden and reported; one person twice is not enough", async () => {
    const q = `meaning of ${tag} plant word`;
    await l.rememberAnswer({ lang: "en", question: q, answers: ["A bad answer that helps nobody."], kind: "study" });
    const row = (await l.learnedFor("en", q))!;
    const one = await given(q, "ai");
    await replies.rateReply(one, false, "p1");
    await replies.rateReply(await given(q, "learned", `learned:${row.id}`), false, "p1");
    expect((await l.getLearned(row.id))?.status).toBe("live");
    // Somebody else can't change the first person's vote; that person can.
    await replies.rateReply(one, true, "p9");
    expect((await db.select().from(s.dishaReplies).where(eq(s.dishaReplies.id, one)))[0]!.rating).toBe(-1);
    await replies.rateReply(await given(q, "learned", `learned:${row.id}`), false, "p2");
    expect(await l.getLearned(row.id)).toMatchObject({ status: "hidden", unhelpful: 3 });
    expect((await r.reportGroups({ reason: "unhelpful_twice", q: tag, page: 1 })).rows).toHaveLength(1);
    expect((await ask(q)).sourceId).not.toBe(`learned:${row.id}`);
  });

  it("merges two wordings, bins, restores, and never keeps prices", async () => {
    const e = await person("Editor");
    const v = { locale: "en" as const, answers: ["Same."], keywords: [], kind: "study" as const, status: "live" as const };
    const a = await l.saveLearned(null, { ...v, question: `define ${tag} osmosis` }, e.id);
    const b = await l.saveLearned(null, { ...v, question: `osmosis ${tag} definition please` }, e.id);
    expect(await l.mergeLearned(a, b, e.id)).toBe(true);
    expect((await l.getLearned(a))?.aliases).toEqual([`osmosis ${tag} definition please`]);
    expect(await l.getLearned(b)).toBeNull();
    expect(await l.restoreLearned(b)).toBe(true);
    await l.trashLearned(b, e.id);
    await l.saveLearned(null, { ...v, question: `osmosis ${tag} definition please` }, e.id);
    expect(await l.restoreLearned(b)).toBe(false);
    await l.rememberAnswer({ lang: "en", question: `what is the ${tag} pro plan price`, answers: ["149 taka"], kind: "help" });
    expect(await l.learnedFor("en", `what is the ${tag} pro plan price`)).toBeNull();
  });

  it("an account that goes takes its name off its reports", async () => {
    const p = await person();
    const rep = await r.reportReply({ ref: await given(`${tag} leaving`, "kb"), locale: "en", reason: "other", question: `${tag} leaving`, answer: "x" }, p);
    if (!("id" in rep)) throw new Error("not kept");
    await db.delete(s.users).where(eq(s.users.id, p.id));
    expect((await db.select().from(s.dishaReports).where(eq(s.dishaReports.id, rep.id)))[0]).toMatchObject({ userId: null });
    expect(await r.reportReply({ ref: crypto.randomUUID(), locale: "en", reason: "other", question: "x", answer: "x" }, null)).toEqual({ error: "invalid" });
  });
});
