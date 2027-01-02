import { and, eq, inArray, like, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/* On a real database (ITEST=1): what is published is known, what changes changes, what goes is gone, by the database's own notes. */
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

const tag = `zqr${Date.now().toString().replace(/\d/g, (d) => "abcdefghij"[Number(d)]!)}`;

describe.runIf(process.env.ITEST)("registry (local Postgres)", { timeout: 240_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let reg: typeof import("./index");
  let find: (typeof import("./find"))["findContent"];
  const made: { article?: string; course?: string; lesson?: string; quote?: string; exam?: string; post?: string; author?: string; user?: string } = {};
  const row = async (kind: string, ref: string) => (await db.select().from(s.contentIndex).where(and(eq(s.contentIndex.kind, kind), eq(s.contentIndex.ref, ref))))[0];

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    reg = await import("./index");
    find = (await import("./find")).findContent;
    await reg.matchAll();
  });
  afterAll(async () => {
    if (made.post) await db.delete(s.forumThreads).where(eq(s.forumThreads.id, made.post));
    if (made.article) await db.delete(s.articles).where(eq(s.articles.id, made.article));
    if (made.course) await db.delete(s.courses).where(eq(s.courses.id, made.course));
    if (made.quote) await db.delete(s.quotes).where(eq(s.quotes.id, made.quote));
    if (made.exam) await db.delete(s.exams).where(eq(s.exams.id, made.exam));
    if (made.user) await db.delete(s.users).where(eq(s.users.id, made.user));
    await db.delete(s.sathiAnswers).where(like(s.sathiAnswers.question, `%${tag}%`));
    await reg.syncChanges();
  });

  it("matches everything without a problem, and a second time writes nothing", async () => {
    const again = await reg.matchAll();
    expect(again.filter((r) => r.problem)).toEqual([]);
    expect(again.filter((r) => r.fixed)).toEqual([]);
  });

  it("has a trigger on every table a connector calls its own", async () => {
    const has = new Set((await db.execute<{ t: string }>(sql`select c.relname as t from pg_trigger g join pg_class c on c.oid = g.tgrelid where g.tgname = 'content_changed'`)).map((r) => r.t));
    expect(reg.CONNECTORS.filter((c) => c.tables.length && !has.has(c.tables[0]!)).map((c) => c.kind)).toEqual([]);
  });

  it("knows a new post, course, quote and exam", async () => {
    const [section] = await db.select().from(s.sections).where(eq(s.sections.isActive, true)).limit(1);
    const [a] = await db.insert(s.articles).values({ sectionId: section!.id, locale: "bn", slug: tag, title: `${tag} লেখা`, body: "নতুন **কথা**", status: "published", publishedAt: new Date() }).returning();
    const [c] = await db.insert(s.courses).values({ slug: tag, title: `${tag} কোর্স`, status: "published", access: "pro" }).returning();
    const [m] = await db.insert(s.courseModules).values({ courseId: c!.id, title: "১" }).returning();
    const [l] = await db.insert(s.courseLessons).values({ courseId: c!.id, moduleId: m!.id, title: `${tag} পাঠ`, body: "গোপন পাঠ" }).returning();
    const [q] = await db.insert(s.quotes).values({ locale: "bn", text: `${tag} বাণী`, author: "কেউ", status: "published" }).returning();
    const [e] = await db.insert(s.exams).values({ slug: tag, title: `${tag} পরীক্ষা`, status: "open", durationMinutes: 20 }).returning();
    Object.assign(made, { article: a!.id, course: c!.id, lesson: l!.id, quote: q!.id, exam: e!.id });
    await reg.syncChanges();
    expect((await row("article", a!.id))?.body).toBe("নতুন কথা");
    expect((await row("exam", e!.id))?.path).toBe(`/exams/${tag}`);
    expect((await row("quote", q!.id))?.title).toContain(tag);
    expect((await row("lesson", l!.id))?.access).toBe(`course:${c!.id}`);
    const seen = (await find(tag, "bn", { member: true, limit: 10 })).map((f) => f.kind);
    expect(seen).toEqual(expect.arrayContaining(["article", "course", "quote", "exam"]));
    expect(seen).not.toContain("lesson");
  });

  it("follows a change, asks for its kept answers to be checked again, and writes nothing when nothing changed", async () => {
    const [kept] = await db.insert(s.sathiAnswers).values({ locale: "bn", question: `${tag} প্রশ্ন`, norm: `${tag} প্রশ্ন`, answers: ["একটা উত্তর"], source: "ai", status: "live", basis: [`article:${made.article}`], checked: 1 }).returning();
    await db.update(s.articles).set({ title: `${tag} বদল` }).where(eq(s.articles.id, made.article!));
    await reg.syncChanges();
    const after = await row("article", made.article!);
    expect(after?.title).toBe(`${tag} বদল`);
    const [k] = await db.select().from(s.sathiAnswers).where(eq(s.sathiAnswers.id, kept!.id));
    expect([k!.checked, k!.checking, k!.status]).toEqual([0, "want", "live"]);
    await db.update(s.articles).set({ title: `${tag} বদল` }).where(eq(s.articles.id, made.article!));
    expect(await reg.syncChanges()).toBe(0);
  });

  it("opens a course's lessons when its access changes", async () => {
    await db.update(s.courses).set({ access: "free" }).where(eq(s.courses.id, made.course!));
    await reg.syncChanges();
    expect((await row("lesson", made.lesson!))?.access).toBe("member");
    expect((await find(`${tag} পাঠ`, "bn")).map((f) => f.kind)).not.toContain("lesson");
  });

  it("keeps members' posts apart, and without their writer", async () => {
    const [g] = await db.select().from(s.forumGroups).where(eq(s.forumGroups.active, true)).limit(1);
    const [u] = await db.insert(s.users).values({ id: tag, name: "Somebody Private", email: `${tag}@example.com`, emailVerified: true }).returning();
    made.user = u!.id;
    const [p] = await db.insert(s.forumThreads).values({ kind: "post", groupId: g!.id, authorId: u!.id, body: `${tag} গ্রুপের কথা` }).returning();
    made.post = p!.id;
    await reg.syncChanges();
    const r = await row("post", p!.id);
    expect(r?.byMember).toBe(true);
    expect(JSON.stringify(r)).not.toContain("Somebody Private");
    expect((await find(tag, "bn", { limit: 10 })).at(-1)?.kind).toBe("post");
    await db.update(s.forumThreads).set({ status: "hidden" }).where(eq(s.forumThreads.id, p!.id));
    await reg.syncChanges();
    expect(await row("post", p!.id)).toBeUndefined();
  });

  it("forgets what is unpublished or deleted, and its kept answers", async () => {
    await db.update(s.articles).set({ status: "draft" }).where(eq(s.articles.id, made.article!));
    await db.update(s.quotes).set({ status: "archived" }).where(eq(s.quotes.id, made.quote!));
    await db.delete(s.exams).where(eq(s.exams.id, made.exam!));
    await db.update(s.courses).set({ status: "archived" }).where(eq(s.courses.id, made.course!));
    await reg.syncChanges();
    expect(await db.select().from(s.contentIndex).where(inArray(s.contentIndex.ref, [made.article!, made.quote!, made.exam!, made.course!, made.lesson!]))).toEqual([]);
    const [k] = await db.select().from(s.sathiAnswers).where(like(s.sathiAnswers.question, `${tag}%`));
    expect(k!.status).toBe("hidden");
  });

  it("compares kept answers a page at a time, and takes out one that went without a note", async () => {
    const learned = reg.CONNECTORS.find((c) => c.kind === "learned")!;
    const ids = (await db.insert(s.sathiAnswers).values([1, 2, 3].map((n) => ({ locale: "bn", question: `${tag} পাতা ${n}`, norm: `${tag} p${n}`, answers: ["উত্তর"], kind: "study", source: "ai", status: "live" }))).returning({ id: s.sathiAnswers.id })).map((r) => r.id).sort();
    const first = await learned.ids!(null, 2);
    expect(first).toEqual([...first].sort());
    expect(await learned.ids!(first[1]!, 1)).not.toContain(first[1]);
    await db.delete(s.contentChanges);
    const [r] = await reg.matchAll("learned");
    expect(r!.fixed).toBe(3);
    await db.update(s.sathiAnswers).set({ status: "hidden" }).where(eq(s.sathiAnswers.id, ids[0]!));
    await db.delete(s.contentChanges);
    expect((await reg.matchAll("learned"))[0]!.fixed).toBe(1);
    expect(await row("learned", ids[0]!)).toBeUndefined();
    expect(await row("learned", ids[2]!)).toBeDefined();
  });

  it("puts right what was missed", async () => {
    await db.delete(s.contentIndex).where(eq(s.contentIndex.kind, "tool"));
    const [r] = await reg.matchAll("tool");
    expect(r!.fixed).toBeGreaterThan(10);
  });
});
