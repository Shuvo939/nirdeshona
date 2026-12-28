import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { GPT_OSS } from "./tasks";

vi.mock("server-only", () => ({}));
const run = vi.fn();
vi.mock("@/lib/env", async (orig) => {
  const real = await orig<typeof import("@/lib/env")>();
  return { ...real, bindings: () => ({ ...real.bindings(), AI: { run } }) };
});
vi.mock("@/lib/settings", async (orig) => {
  const real = await orig<typeof import("@/lib/settings")>();
  return { ...real, setting: async (k: string) => (k === "free.help.guest" ? 3 : k === "free.translation.guest" ? 1 : real.setting(k as never)) };
});

const said = (o: unknown) => ({ choices: [{ message: { content: JSON.stringify(o) }, finish_reason: "stop" }], usage: { neurons: 5 } });

describe.runIf(process.env.ITEST)("free AI jobs (local Postgres, AI mocked)", () => {
  const TAG = `itest-free-${Date.now()}`;
  const load = async () => {
    const [{ db }, s, orm] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("drizzle-orm")]);
    return { db, s, ...orm };
  };
  let postId = "";
  beforeAll(async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const { db, s } = await load();
    await db.insert(s.users).values({ id: TAG, name: "Free test", email: `${TAG}@example.invalid`, emailVerified: true });
    const [section] = await db.select({ id: s.sections.id }).from(s.sections).limit(1);
    const [p] = await db.insert(s.articles).values({ sectionId: section.id, slug: TAG, locale: "en", title: "Free test", body: "x", status: "published" }).returning({ id: s.articles.id });
    postId = p.id;
  }, 60_000);
  beforeEach(() => void run.mockReset());
  afterAll(async () => {
    const { db, s, eq, like } = await load();
    await db.delete(s.aiFreeUse).where(like(s.aiFreeUse.who, `%${TAG}%`));
    await db.delete(s.aiTasks).where(eq(s.aiTasks.by, TAG));
    if (postId) await db.delete(s.articles).where(eq(s.articles.id, postId));
    await db.delete(s.users).where(eq(s.users.id, TAG));
    vi.unstubAllEnvs();
  });

  it("gives a guest exactly today's number, also at the same moment", async () => {
    const { takeFree } = await import("./free-use");
    const got = await Promise.all(Array.from({ length: 8 }, () => takeFree({ guest: `g:${TAG}` }, "help")));
    expect(got.filter(Boolean)).toHaveLength(3);
    // Another browser at the same address has its own, and a member has the member's number.
    expect(await takeFree({ guest: `g:${TAG}-2` }, "help")).toBe(true);
    expect(await takeFree({ userId: TAG }, "help")).toBe(true);
  });

  it("tells browsers behind one address apart, and keeps no address", async () => {
    const { personOf } = await import("./free-use");
    const h = (ua: string) => new Headers({ "cf-connecting-ip": "203.0.113.7", "user-agent": ua });
    const [a, a2, b] = await Promise.all([personOf(null, h("one")), personOf(null, h("one")), personOf(null, h("two"))]);
    expect(a).toEqual(a2);
    expect(a).not.toEqual(b);
    expect(JSON.stringify(a)).not.toContain("203.0");
    expect(await personOf("u1", h("one"))).toEqual({ userId: "u1" });
  });

  it("the owner's choice comes first, and one press goes back", async () => {
    const { setTask, taskChain, undoTask } = await import("./task-store");
    await setTask("support", { provider: "gemini", model: "gemini-3.1-flash-lite" }, TAG);
    expect((await taskChain("support"))[0].model).toBe("gemini-3.1-flash-lite");
    expect(await undoTask("support", TAG)).toBeNull();
    expect((await taskChain("support"))[0].model).toBe(GPT_OSS);
    expect((await undoTask("support", TAG))?.model).toBe("gemini-3.1-flash-lite");
    const { taskOverview } = await import("@/lib/admin/ai-tasks");
    expect((await taskOverview()).find((r) => r.id === "support")).toMatchObject({ back: null, by: "Free test" });
  });

  it("translates once, makes the old machine's again, and says when today's are used up", async () => {
    const { db, s, eq } = await load();
    const { translateComments } = await import("@/lib/community/translate");
    const add = async (body: string) => (await db.insert(s.comments).values({ articleId: postId, userId: TAG, body, locale: "en", status: "visible" }).returning({ id: s.comments.id }))[0].id;
    const [a, b] = [await add("This was really helpful, thank you!"), await add("Please write more about sleep and focus.")];
    await db.insert(s.commentTranslations).values({ commentId: a, locale: "bn", body: "পুরোনো", provider: "workers-ai", model: "@cf/meta/m2m100-1.2b" });
    const me = { guest: `g:${TAG}-t` };
    run.mockResolvedValue(said({ items: [{ id: "1", text: "এটা সত্যিই অনেক কাজে লেগেছে, ধন্যবাদ!" }] }));
    expect((await translateComments([a], "bn", me)).translations[a]).toContain("কাজে লেগেছে");
    expect((await translateComments([a], "bn", me)).limited).toBeUndefined();
    expect(run).toHaveBeenCalledTimes(1);
    expect(await translateComments([b], "bn", me)).toEqual({ translations: {}, limited: true });
    const [row] = await db.select().from(s.commentTranslations).where(eq(s.commentTranslations.commentId, a));
    expect(row.model).toContain(GPT_OSS);
  });

  it("keeps the original when a translation lost something", async () => {
    const { db, s } = await load();
    const { translateComments } = await import("@/lib/community/translate");
    const [c] = await db.insert(s.comments).values({ articleId: postId, userId: TAG, body: "My marks went from 62 to 81 this year.", locale: "en", status: "visible" }).returning({ id: s.comments.id });
    run.mockResolvedValue(said({ items: [{ id: "1", text: "এ বছর আমার নম্বর অনেক বেড়েছে, খুব খুশি।" }] }));
    expect(await translateComments([c.id], "bn")).toEqual({ translations: {} });
  });

  it("someone in distress is answered at once, by us and not by a model, whatever was used up", async () => {
    const { dishaReply } = await import("@/lib/help/disha");
    for (const message of ["আমি আর বাঁচতে চাই না", "I want to kill myself"]) {
      const r = await dishaReply({ message, history: [], uiLocale: "bn", viewer: null, path: "/bn", person: { guest: `g:${TAG}` } });
      expect(r.source).toBe("chat");
      expect(r.text).toMatch(/999|৯৯৯/);
    }
    expect(run).not.toHaveBeenCalled();
  });

  it("over the day's answers Disha says so and offers people", async () => {
    const { dishaReply } = await import("@/lib/help/disha");
    const r = await dishaReply({ message: "zorbly quxward flimmer nable vortish", history: [], uiLocale: "en", viewer: null, path: "/en", person: { guest: `g:${TAG}` } });
    expect(r).toMatchObject({ source: "fallback", handoff: true });
    expect(r.text).toContain("used up");
    expect(run).not.toHaveBeenCalled();
  });
});
