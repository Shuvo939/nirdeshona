import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("what Disha knows about a member (local Postgres)", () => {
  const [me, other] = [`itest-known-${Date.now()}`, `itest-known-b-${Date.now()}`];
  beforeAll(async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    await db.insert(s.users).values([me, other].map((id) => ({ id, name: "Known test", email: `${id}@example.invalid`, emailVerified: true })));
  });
  afterAll(async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    await db.delete(s.users).where(inArray(s.users.id, [me, other]));
  });

  it("learns a subject and a stuck chapter only when they come back, shows both, and forgets them for good", { timeout: 90_000 }, async () => {
    const { recordEvents } = await import("@/lib/feed/learn");
    const { studyOf } = await import("@/lib/feed/activity");
    const { forget, knownOf } = await import("./known");
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const ask = (who: string) => recordEvents(who, [{ type: "ask", topic: "sub:ict", stuck: "ict/3" }]);

    await ask(me);
    expect((await studyOf(me)).stuck).toEqual([]);
    await ask(me);
    await ask(other);
    await ask(other);
    // What isn't a subject or a chapter of ours is not kept, whoever sends it.
    await recordEvents(me, [{ type: "ask", topic: "sub:islam-politics" }, { type: "ask", topic: "#secret" }, { type: "ask", topic: "sub:ict", stuck: "my words" }]);
    const rows = await db.select({ key: s.feedInterests.key }).from(s.feedInterests).where(eq(s.feedInterests.userId, me));
    expect(rows.map((r) => r.key).sort()).toEqual(["c:ict/3", "t:sub:ict"]);

    expect((await studyOf(me)).stuck).toEqual(["ict/3"]);
    const known = await knownOf(me, "bn");
    expect(known).toMatchObject({ learn: true, stuck: [{ key: "c:ict/3" }], interests: [{ key: "t:sub:ict" }], level: null });
    expect(known.stuck[0].name).toMatch(/^আইসিটি: .{5}/);

    expect(await forget(me, "c:ict/3")).toBe(1);
    expect((await studyOf(me)).stuck).toEqual([]);
    expect(await forget(me, "all")).toBe(1);
    expect(await knownOf(me, "bn")).toMatchObject({ stuck: [], interests: [] });
    expect((await studyOf(other)).stuck).toEqual(["ict/3"]);
  });

  it("learns and uses nothing while learning is off", { timeout: 60_000 }, async () => {
    const { recordEvents } = await import("@/lib/feed/learn");
    const { studyOf } = await import("@/lib/feed/activity");
    const { writePrefs } = await import("@/lib/prefs");
    const { knownOf } = await import("./known");
    await writePrefs(other, { learn: false });
    await recordEvents(other, [{ type: "ask", topic: "sub:math", stuck: "math" }]);
    expect((await studyOf(other)).stuck).toEqual([]);
    expect((await knownOf(other, "en")).stuck).toEqual([{ key: "c:ict/3", name: expect.any(String) }]);
  });

  it("keeps how they want the answers, a part at a time, and the rest of their choices with it", { timeout: 60_000 }, async () => {
    const { readPrefs, writePrefs } = await import("@/lib/prefs");
    const { saveStyle } = await import("./known");
    const { lightOf } = await import("./mine");
    await writePrefs(me, { text: "lg" });
    await saveStyle(me, { length: "short" });
    await saveStyle(me, { address: "tumi" });
    expect(await readPrefs(me)).toMatchObject({ text: "lg", disha: { length: "short", address: "tumi", first: "direct" } });
    expect(await lightOf(me)).toEqual({ examUntil: null, style: { length: "short", address: "tumi", first: "direct" } });
  });
});
