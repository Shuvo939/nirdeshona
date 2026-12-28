import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {}, unstable_cache: (f: unknown) => f }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: {}, ctx: { waitUntil: () => {} } }) }));

/** Needs a scratch database: ITEST=1 (see .github/workflows/ci.yml). */
describe.runIf(process.env.ITEST)("quotes: reactions, collections, sending in, the daily quote", () => {
  const me = `t-${randomUUID()}`;
  const you = `t-${randomUUID()}`;
  const ids: string[] = [];
  let db: typeof import("@/lib/db").db;
  let s: typeof import("@/lib/db/schema");
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    for (const id of [me, you]) await db.insert(s.users).values({ id, name: "পরীক্ষা", email: `${id}@example.test` });
    for (let i = 0; i < 2; i++) ids.push((await db.insert(s.quotes).values({ text: `পরীক্ষার বাণী ${randomUUID()}`, author: "পরীক্ষা লেখক", status: "published" }).returning({ id: s.quotes.id }))[0].id);
  });
  afterAll(async () => {
    await db.delete(s.quotes).where(inArray(s.quotes.id, ids));
    await db.delete(s.quotes).where(inArray(s.quotes.submittedBy, [me, you]));
    await db.delete(s.users).where(inArray(s.users.id, [me, you]));
  });

  it("keeps an old like as a like, and one reaction per reader", async () => {
    const Q = await import("./queries");
    await db.insert(s.quoteLikes).values({ quoteId: ids[0], userId: you }); // as it was written before reactions
    expect(await Q.quoteReactions(ids[0])).toEqual({ like: 1 });
    expect((await Q.toggleQuote(me, ids[0], "like", true, "love"))?.likes).toBe(2);
    expect((await Q.toggleQuote(me, ids[0], "like", true, "wow"))?.counts).toEqual({ like: 1, wow: 1 });
    expect((await Q.viewerQuoteState(me, ids)).mine).toEqual({ [ids[0]]: "wow" });
    expect((await Q.toggleQuote(me, ids[0], "like", false))?.likes).toBe(1);
    expect((await Q.quoteReactors(ids[0])).map((r) => r.id)).toEqual([you]);
  });

  it("collections are private until shared, and come back from the Trash; saves stay", async () => {
    const C = await import("./collections");
    const { restoreMember } = await import("@/lib/trash/member");
    const id = await C.createSet(me, "সাহস");
    expect(await C.putInSet(me, id, ids[0], true)).toBe("ok");
    expect(await C.putInSet(me, id, ids[0], true)).toBe("ok"); // twice is once
    expect(await C.putInSet(you, id, ids[1], true)).toBe("not_found");
    expect((await C.mySets(me, ids[0]))[0]).toMatchObject({ name: "সাহস", n: 1, has: true, isPublic: false });
    expect(await C.getSet(id, you, "bn", 10)).toBeNull();
    expect(await C.getSet(id, null, "bn", 10)).toBeNull();
    expect(await C.updateSet(you, id, { isPublic: true })).toBe(false);
    await C.updateSet(me, id, { isPublic: true, name: "সাহসের কথা" });
    expect(await C.getSet(id, null, "bn", 10)).toMatchObject({ name: "সাহসের কথা", own: false, n: 1 });
    await C.deleteSet(me, id);
    expect(await C.getSet(id, me, "bn", 10)).toBeNull();
    expect(await db.select().from(s.quoteSaves).where(eq(s.quoteSaves.userId, me))).toHaveLength(1);
    expect(await restoreMember(you, "quoteSet", id)).toBe(false);
    expect(await restoreMember(me, "quoteSet", id)).toBe(true);
    expect((await C.getSet(id, me, "bn", 10))?.n).toBe(1);
  });

  it("a member's quote waits for staff, and the same words are not taken twice", async () => {
    const S = await import("./submit");
    const { getQuote } = await import("./queries");
    const text = `নতুন কথা — ${randomUUID()}!`;
    const r = await S.submitQuote(me, { text, author: "পরীক্ষা লেখক", source: "একটি বই", categoryId: null, locale: "bn" });
    expect(r.ok).toBe(true);
    const id = (r as { id: string }).id;
    expect(await getQuote("bn", id)).toBeNull();
    expect(await S.submitQuote(you, { text: text.replace(" — ", "  ").replace("!", "।"), author: "অন্য", source: "x y z", categoryId: null, locale: "bn" })).toEqual({ ok: false, error: "same", path: null });
    expect(await S.decideSubmission(id, { publish: true, checked: true })).toBe(true);
    expect(await S.decideSubmission(id, { publish: false })).toBe(false); // already decided
    expect(await getQuote("bn", id)).toMatchObject({ sourceState: "checked" });
    expect(await S.submitQuote(you, { text, author: "অন্য", source: "x y z", categoryId: null, locale: "bn" })).toMatchObject({ error: "same", path: `/quotes/general/${id}` });
    expect((await S.mySubmissions(me))[0]).toMatchObject({ id, status: "published" });
    expect((await db.select().from(s.notifications).where(eq(s.notifications.userId, me)))).toHaveLength(1);
  });

  it("each day's quote is chosen once and never changes; nothing is sent unasked", async () => {
    const D = await import("./daily");
    const { dhakaToday } = await import("./days");
    const a = await D.dailyQuotes("bn");
    expect(a.map((x) => x.day)).toHaveLength(4);
    expect((await D.dailyQuotes("bn")).map((x) => x.quote.id)).toEqual(a.map((x) => x.quote.id));
    expect((await D.dayArchive("bn"))[0].day).toBe(dhakaToday());
    expect(await D.quoteHourOf(me)).toBeNull();
    await D.setQuoteHour(me, 9);
    const nine = new Date(`${dhakaToday()}T03:07:00Z`);
    const before = await db.select().from(s.notifications).where(and(eq(s.notifications.userId, me), eq(s.notifications.kind, "quote")));
    expect(before).toHaveLength(0);
    await D.sendDailyQuotes(nine);
    await D.sendDailyQuotes(nine); // a repeated run
    expect(await db.select().from(s.notifications).where(and(eq(s.notifications.userId, me), eq(s.notifications.kind, "quote")))).toHaveLength(1);
    expect(await db.select().from(s.notifications).where(and(eq(s.notifications.userId, you), eq(s.notifications.kind, "quote")))).toHaveLength(0);
  });

  it("a comment on a quote links back to it", async () => {
    const C = await import("@/lib/community/comments");
    const r = await C.addComment({ id: me, name: "পরীক্ষা", staff: true }, { kind: "quote", id: ids[1] }, "সুন্দর কথা", null, "bn");
    expect(r.ok).toBe(true);
    expect(await C.listThread({ kind: "quote", id: ids[1] }, null, "bn")).toHaveLength(1);
    expect((await C.myComments(me))[0].where?.path).toContain(`/quotes/general/${ids[1]}#comment-`);
    const { browseQuotes } = await import("./queries");
    expect((await browseQuotes({ locale: "bn", sort: "latest", author: "পরীক্ষা লেখক", limit: 10 })).find((q) => q.id === ids[1])?.comments).toBe(1);
  });

  it("keeps a link picture only for the words it was drawn from", async () => {
    const P = await import("./share-picture");
    const S = await import("./queries");
    const key = `quotes/2026/01/${randomUUID()}.jpg`;
    await db.insert(s.media).values({ bucket: "public", key, mime: "image/jpeg", size: 1, uploadedBy: me });
    const q = (await P.missingPictures(500)).find((x) => x.id === ids[0])!;
    expect(q.unsure).toBe(true);
    expect(await P.keepPicture(ids[0], "quotes/no-such-file.jpg", q.mark)).toBeNull();
    await db.update(s.quotes).set({ source: "নতুন উৎস" }).where(eq(s.quotes.id, ids[0]));
    expect(await P.keepPicture(ids[0], key, q.mark)).toBeNull();
    const again = (await P.missingPictures(500)).find((x) => x.id === ids[0])!;
    expect(await P.keepPicture(ids[0], key, again.mark)).toEqual({ category: null });
    expect((await S.getQuote("bn", ids[0]))?.shareImage).toBe(key);
    expect((await P.missingPictures(500)).some((x) => x.id === ids[0])).toBe(false);
    await db.delete(s.media).where(eq(s.media.key, key));
  });

  it("asks only quotes with a checked source and a known author", async () => {
    const { quizPool } = await import("./queries");
    const pool = await quizPool("bn", 500);
    expect(pool.some((x) => ids.includes(x.id))).toBe(false);
  });
});
