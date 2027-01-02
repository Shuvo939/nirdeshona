import { and, eq, inArray, like, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Finding by meaning on a real Postgres with pgvector (CI has it; where it is missing these are passed over), with
 * the model pretended: what it may never show, and that the same words are asked once.
 */
const h = vi.hoisted(() => ({ asked: [] as string[], down: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai", () => ({
  // Sleep, money and law are three directions; everything else is a fourth.
  embed: async (texts: string[]) => {
    h.asked.push(...texts);
    if (h.down) return null;
    return texts.map((t) => {
      const v = new Array<number>(1024).fill(0);
      v[/ঘুম|রাতে জেগে/.test(t) ? 0 : /টাকা|বাজেট/.test(t) ? 1 : /আইন/.test(t) ? 2 : 3] = 1;
      v[10] = (t.length % 7) / 100;
      return v;
    });
  },
}));

describe.runIf(process.env.ITEST)("finding by meaning (Postgres with pgvector)", { timeout: 60_000 }, () => {
  const kind = "help";
  const tag = `itest-mean-${Date.now()}`;
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let m: typeof import("./index");
  let ready = false;
  const long = "এখানে আরও অনেক কথা আছে, যাতে লেখাটা ছোট শিরোনাম বলে ধরা না হয়, যেমন কীভাবে শুরু করবেন।";
  const put = (ref: string, title: string, o: Partial<typeof import("@/lib/db/schema").contentIndex.$inferInsert> = {}) =>
    db
      .insert(s.contentIndex)
      .values({ kind, ref: `${tag}-${ref}`, locale: "bn", access: "all", title, body: long, path: `/help/${ref}`, hash: `${title}-${ref}`, ...o })
      .onConflictDoUpdate({ target: [s.contentIndex.kind, s.contentIndex.ref, s.contentIndex.locale], set: { title, hash: `${title}-${ref}-${Date.now()}`, ...o } });
  const find = async (q: string, o: object = {}) => (await m.findByMeaning(q, { lang: "bn", kinds: [kind], limit: 10, ...o })).filter((n) => n.ref.startsWith(tag)).map((n) => n.ref.slice(tag.length + 1));
  const mine = () => h.asked.filter((t) => t.includes(long));

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    m = await import("./index");
    ready = await m.meaningReady();
    if (!ready) return;
    // Only this test's rows: whatever else waits is none of its business.
    await put("sleep", "ভালো ঘুমের রুটিন");
    await put("nap", "দুপুরের ঘুম");
    await put("money", "মাসিক বাজেট");
    await put("member", "সদস্যদের ঘুমের খাতা", { access: "member" });
    await put("paid", "কোর্সের ঘুমের পাঠ", { access: "course:x" });
    await put("over", "ঘুম নিয়ে শেষ হওয়া আয়োজন", { endsAt: new Date(Date.now() - 1000) });
    await put("english", "ঘুম but for English readers", { locale: "en" });
    await m.syncMeaning(5000);
  });
  beforeEach((t) => {
    if (!ready) t.skip();
    Object.assign(h, { asked: [], down: false });
  });
  afterAll(async () => {
    await db.delete(s.contentIndex).where(like(s.contentIndex.ref, `${tag}%`));
  });

  it("finds it in other words, and never what this reader may not see", async () => {
    expect((await find("রাতে জেগে থাকি")).sort()).toEqual(["nap", "sleep"]);
    expect((await find("রাতে জেগে থাকি", { member: true })).sort()).toEqual(["member", "nap", "sleep"]);
    expect(await find("টাকা জমাব")).toEqual(["money"]);
  });

  it("asks for the same question once, and has nothing when the model is silent", async () => {
    await find("রাতে জেগে থাকা নিয়ে");
    await find("  রাতে জেগে   থাকা নিয়ে ");
    expect(h.asked).toEqual(["রাতে জেগে থাকা নিয়ে"]);
    h.down = true;
    expect(await find("অন্য একটা প্রশ্ন")).toEqual([]);
  });

  it("things like this one, without itself and without the model", async () => {
    const near = await m.likeThis({ kind, ref: `${tag}-sleep`, locale: "bn" }, { lang: "bn", kinds: [kind] });
    expect(near.map((n) => n.ref)).toContain(`${tag}-nap`);
    expect(near.map((n) => n.ref)).not.toContain(`${tag}-sleep`);
    expect(near.map((n) => n.ref)).not.toContain(`${tag}-money`);
    expect(h.asked).toEqual([]);
  });

  it("asks again only when the words changed, and forgets what left the list", async () => {
    await put("nap", "দুপুরের ঘুম", { level: "hsc" });
    await m.syncMeaning(5000);
    expect(mine()).toEqual([]);
    await put("nap", "দুপুরের আইন");
    await m.syncMeaning(5000);
    expect(mine()).toHaveLength(1);
    expect(await find("রাতে জেগে থাকি")).toEqual(["sleep"]);
    await db.delete(s.contentIndex).where(and(eq(s.contentIndex.kind, kind), inArray(s.contentIndex.ref, [`${tag}-sleep`])));
    expect(await find("রাতে জেগে থাকি")).toEqual([]);
    const [{ n }] = await db.execute<{ n: number }>(sql`select count(*)::int as n from embeddings where ref = ${`${tag}-sleep`}`);
    expect(n).toBe(0);
  });
});
