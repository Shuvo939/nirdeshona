import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {}, unstable_cache: (f: unknown) => f }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: {}, ctx: { waitUntil: () => {} } }) }));

/** Needs a scratch database: ITEST=1 (see .github/workflows/ci.yml). */
describe.runIf(process.env.ITEST)("quotes for you", () => {
  const run = randomUUID().slice(0, 8);
  const [brave, bookish, off, fresh] = ["brave", "bookish", "off", "fresh"].map((x) => `t-${x}-${run}`);
  const readers = [brave, bookish, off, fresh];
  const by: Record<string, string[]> = { courage: [], books: [], faith: [] };
  let db: typeof import("@/lib/db").db;
  let s: typeof import("@/lib/db/schema");
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    for (const id of readers) await db.insert(s.users).values({ id, name: "পাঠক", email: `${id}@example.test` });
    await db.insert(s.profiles).values({ userId: off, prefs: { learn: false } as never });
    for (let a = 0; a < 6; a++) {
      const [who] = await db.insert(s.quoteAuthors).values({ slug: `t-${run}-${a}`, nameBn: `লেখক ${run} ${a}`, nameEn: `Author ${run} ${a}` }).returning({ id: s.quoteAuthors.id });
      for (const tag of Object.keys(by))
        for (let i = 0; i < 2; i++) {
          const [q] = await db.insert(s.quotes).values({ text: `বাণী ${run} ${tag} ${a} ${i}`, author: `লেখক ${run} ${a}`, authorId: who.id, tags: [tag], status: "published", locale: "bn" }).returning({ id: s.quotes.id });
          by[tag].push(q.id);
        }
    }
  }, 60_000);
  afterAll(async () => {
    await db.delete(s.quotes).where(inArray(s.quotes.id, Object.values(by).flat()));
    await db.delete(s.quoteAuthors).where(like(s.quoteAuthors.slug, `t-${run}-%`));
    await db.delete(s.users).where(inArray(s.users.id, readers));
  });
  const forReader = async (userId: string | null, signals = {}) => (await (await import("./for-you")).quotesForYou({ locale: "bn", userId, seed: "s1", skip: [], limit: 30, signals })).items;
  /** How many of the first twelve are about this, whoever put them in the database. */
  const share = async (items: { id: string }[], tag: string) =>
    (await db.select({ tags: s.quotes.tags }).from(s.quotes).where(inArray(s.quotes.id, items.slice(0, 12).map((q) => q.id)))).filter((q) => q.tags.includes(tag)).length;

  it("two readers see their own order, and it follows a change of heart", { timeout: 60_000 }, async () => {
    const { recordEvents } = await import("@/lib/feed/learn");
    const like3 = (ids: string[]) => ids.slice(0, 3).map((id) => ({ type: "save" as const, item: `s:${id}` }));
    await recordEvents(brave, like3(by.courage));
    await recordEvents(bookish, like3(by.books));
    const [a, b] = [await forReader(brave), await forReader(bookish)];
    expect(a.map((q) => q.id)).not.toEqual(b.map((q) => q.id));
    expect(await share(a, "courage")).toBeGreaterThan(await share(b, "courage"));
    expect(await share(b, "books")).toBeGreaterThan(await share(a, "books"));
    // Something new is mixed in, and no author stands next to themselves.
    expect(await share(a, "courage")).toBeLessThan(12);
    for (const list of [a, b]) for (let i = 1; i < list.length; i++) expect(list[i].author).not.toBe(list[i - 1].author);
    await recordEvents(brave, [...by.courage.slice(3, 6).map((id) => ({ type: "less" as const, item: `s:${id}` })), ...by.books.slice(0, 6).map((id) => ({ type: "save" as const, item: `s:${id}` }))]);
    expect(await share(await forReader(brave), "books")).toBeGreaterThan(await share(a, "books"));
  });

  it("keeps nothing about faith or politics, and nothing at all when learning is off", { timeout: 60_000 }, async () => {
    const { recordEvents } = await import("@/lib/feed/learn");
    await recordEvents(fresh, by.faith.map((id) => ({ type: "save" as const, item: `s:${id}` })));
    await recordEvents(off, by.courage.map((id) => ({ type: "read" as const, item: `s:${id}` })));
    for (const u of [fresh, off]) {
      expect(await db.select().from(s.feedInterests).where(eq(s.feedInterests.userId, u))).toEqual([]);
      expect(await db.select().from(s.feedItemState).where(eq(s.feedItemState.userId, u))).toEqual([]);
    }
  });

  it("a visitor's own browser is enough, and paging repeats nothing", { timeout: 60_000 }, async () => {
    const { quotesForYou, sayingsForFeed } = await import("./for-you");
    const a = await forReader(null, { cats: { "say:courage": 20 } });
    const b = await forReader(null, { cats: { "say:books": 20 } });
    expect(await share(a, "courage")).toBeGreaterThan(await share(b, "courage"));
    const one = await quotesForYou({ locale: "bn", userId: null, seed: "s1", skip: [], limit: 10 });
    const two = await quotesForYou({ locale: "bn", userId: null, seed: "s1", skip: one.items.map((q) => q.id), limit: 10 });
    expect(one.more).toBe(true);
    expect(two.items.some((q) => one.items.some((x) => x.id === q.id))).toBe(false);
    expect(two.items[0].author).not.toBe(one.items.at(-1)!.author);
    // The community feed gets no quote about faith.
    for (let i = 0; i < 10; i++) for (const q of await sayingsForFeed({ locale: "bn", seed: `x${i}`, topics: {} })) expect(q.quiet).toBe(false);
  });

  it("finds an author spelled a little wrong", { timeout: 60_000 }, async () => {
    const { browseQuotes } = await import("./queries");
    expect((await browseQuotes({ locale: "bn", sort: "latest", q: `লেখকক ${run}`, limit: 5 })).length).toBeGreaterThan(0);
  });
});
