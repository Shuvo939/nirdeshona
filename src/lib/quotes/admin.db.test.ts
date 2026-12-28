import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {}, unstable_cache: (f: unknown) => f }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: {}, ctx: { waitUntil: () => {} } }) }));

/** Needs a scratch database: ITEST=1 (see .github/workflows/ci.yml). */
describe.runIf(process.env.ITEST)("the staff side of quotes", () => {
  const run = randomUUID().slice(0, 8);
  const [me, you] = [`t-a-${run}`, `t-b-${run}`];
  let db: typeof import("@/lib/db").db;
  let s: typeof import("@/lib/db/schema");
  let A: typeof import("./admin");
  const blank = { bioBn: null, bioEn: null, bornYear: null, bornDay: null, diedYear: null, diedDay: null, photoUrl: null, photoCredit: null, quiet: false };
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    A = await import("./admin");
    for (const id of [me, you]) await db.insert(s.users).values({ id, name: "পরীক্ষা", email: `${id}@example.test` });
  });
  afterAll(async () => {
    await db.delete(s.quotes).where(like(s.quotes.text, `%${run}%`));
    await db.delete(s.quoteAuthors).where(like(s.quoteAuthors.nameEn, `%${run}%`));
    await db.delete(s.users).where(inArray(s.users.id, [me, you]));
  });
  const quote = async (text: string, authorId?: string) => (await db.insert(s.quotes).values({ text: `${text} ${run}`, author: "A", authorId, status: "published" }).returning({ id: s.quotes.id }))[0].id;

  it("joins two spellings: quotes, followers and the old address go to the one kept", async () => {
    const one = await A.saveAuthor(null, { ...blank, nameBn: "", nameEn: `Kept ${run}`, aliases: [] });
    const two = await A.saveAuthor(null, { ...blank, nameBn: "", nameEn: `Double ${run}`, aliases: [], quiet: true });
    expect(await A.saveAuthor(two, { ...blank, nameBn: "", nameEn: `kept  ${run}`, aliases: [] })).toBe("taken");
    const q = await quote("joined", two);
    await db.insert(s.quoteAuthorFollows).values([{ authorId: two, userId: me }, { authorId: two, userId: you }, { authorId: one, userId: you }]);
    expect(await A.mergeAuthors(two, one)).toBe(true);
    expect(await A.mergeAuthors(two, one)).toBe(false);
    expect((await db.select().from(s.quotes).where(eq(s.quotes.id, q)))[0].authorId).toBe(one);
    expect(await db.select().from(s.quoteAuthorFollows).where(eq(s.quoteAuthorFollows.authorId, one))).toHaveLength(2);
    expect(await A.authorRow(one)).toMatchObject({ aliases: [`Double ${run}`], quiet: true });
    const { getAuthor } = await import("./queries");
    expect(await getAuthor((await A.authorRow(two))!.slug)).toEqual({ moved: (await A.authorRow(one))!.slug });
  });

  it("keeps one of two quotes and loses no reaction, save or collection", async () => {
    const [keep, drop] = [await quote("same"), await quote("same.")];
    await db.insert(s.quoteLikes).values([{ quoteId: drop, userId: me, kind: "love" }, { quoteId: drop, userId: you }, { quoteId: keep, userId: you }]);
    await db.insert(s.quoteSaves).values({ quoteId: drop, userId: me });
    const [set] = await db.insert(s.quoteCollections).values({ userId: me, name: "x" }).returning({ id: s.quoteCollections.id });
    await db.insert(s.quoteCollectionItems).values({ collectionId: set.id, quoteId: drop });
    expect((await A.repeatedQuotes()).some((g) => g.same && g.items.some((x) => x.id === keep) && g.items.some((x) => x.id === drop))).toBe(true);
    expect(await A.mergeQuotes(drop, keep, me)).toBe(true);
    const { quoteReactions } = await import("./queries");
    expect(await quoteReactions(keep)).toEqual({ love: 1, like: 1 });
    expect(await db.select().from(s.quoteSaves).where(eq(s.quoteSaves.quoteId, keep))).toHaveLength(1);
    expect(await db.select().from(s.quoteCollectionItems).where(eq(s.quoteCollectionItems.quoteId, keep))).toHaveLength(1);
    expect((await db.select().from(s.quotes).where(eq(s.quotes.id, drop)))[0].trashedAt).not.toBeNull();
    expect(await A.mergeQuotes(drop, keep, me)).toBe(false);
  });

  it("plans only days to come, and only published quotes", async () => {
    const { dhakaToday } = await import("./days");
    const { dailyQuotes } = await import("./daily");
    const q = await quote("planned");
    const day = dhakaToday(Date.now() + 86_400_000);
    const before = await db.select().from(s.quoteDays).where(eq(s.quoteDays.day, day));
    expect(await A.planDay(dhakaToday(), "bn", q)).toBe("past");
    expect(await A.planDay(day, "bn", q)).toBe("ok");
    expect((await dailyQuotes("bn")).find((d) => d.day === day)?.quote.id).toBe(q);
    await A.unplanDay(day, "bn");
    expect((await A.plannedDays()).some((d) => d.day === day && d.locale === "bn")).toBe(false);
    for (const b of before) await db.insert(s.quoteDays).values(b).onConflictDoNothing();
    await db.update(s.quotes).set({ status: "draft" }).where(eq(s.quotes.id, q));
    expect(await A.planDay(day, "bn", q)).toBe("unpublished");
  });

  it("imports what is new as drafts, once", async () => {
    const csv = `quote,author,source,checked,url,tags\nImported one ${run},Writer ${run},Book 1,yes,https://example.org/1,courage|nonsense-tag\nimported ONE ${run}!,Writer ${run},Book 1,,,\n,Nobody,,,,`;
    const plan = await A.planImport(csv);
    expect(plan.rows.map((r) => r.state)).toEqual(["new", "same", "error"]);
    expect(plan.rows[0]).toMatchObject({ newAuthor: true, unknown: ["nonsense-tag"] });
    expect(await A.runImport(csv, me)).toMatchObject({ added: 1, same: 1, errors: 1 });
    expect((await A.runImport(csv, me)).added).toBe(0);
    const [q] = await db.select().from(s.quotes).where(eq(s.quotes.text, `Imported one ${run}`));
    expect(q).toMatchObject({ status: "draft", sourceState: "checked", checkedBy: me, checkedUrl: "https://example.org/1", locale: "en" });
    await A.decideSource(q.id, { checked: false, source: "Book 1", checkedUrl: null, staffNote: "not on the page" }, me);
    expect((await A.sourceQueue(1, 1000)).rows.some((r) => r.id === q.id && r.staffNote === "not on the page")).toBe(true);
    expect((await A.quoteNumbers()).all.published).toBeGreaterThan(0);
  });
});
