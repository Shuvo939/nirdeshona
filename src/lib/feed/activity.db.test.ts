import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("activity cards (local Postgres)", () => {
  const id = `itest-act-${Date.now()}`;
  beforeAll(async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    await db.insert(s.users).values({ id, name: "Reader", email: `${id}@example.invalid`, emailVerified: true });
  });
  afterAll(async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    await db.delete(s.users).where(eq(s.users.id, id));
  });

  it("asks a new member for their class, and gives a visitor things to do without answers", { timeout: 60_000 }, async () => {
    const { feedActivities, studyOf } = await import("./activity");
    const study = await studyOf(id);
    expect(study).toMatchObject({ hasProfile: false, results: [], due: 0, attempt: null });
    const mine = await feedActivities({ locale: "bn", page: 0, seed: "s", userId: id, study });
    expect(mine[0].kind).toBe("class");
    const guest = await feedActivities({ locale: "bn", page: 0, seed: "s", userId: null, study: null, cached: true });
    expect(guest.some((a) => a.kind === "class" || a.kind === "continue" || a.kind === "live")).toBe(false);
    expect(JSON.stringify(guest)).not.toMatch(/isCorrect|explanation/);
  });

  it("fits the member's class, and an answered question doesn't come back", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { feedActivities, rememberQuestion, studyOf } = await import("./activity");
    await db.insert(s.profiles).values({ userId: id, levelSlug: "hsc", accountType: "student" }).onConflictDoUpdate({ target: s.profiles.userId, set: { levelSlug: "hsc" } });
    const cards = async () => feedActivities({ locale: "bn", page: 0, seed: "s", userId: id, study: await studyOf(id) });
    const first = await cards();
    expect(first.some((a) => a.kind === "class")).toBe(false);
    const q = first.find((a) => a.kind === "question");
    expect(q).toBeTruthy();
    if (q?.kind !== "question") return;
    const [row] = await db.select({ level: s.levels.slug }).from(s.questions).innerJoin(s.levels, eq(s.levels.id, s.questions.levelId)).where(eq(s.questions.id, q.q.id));
    expect(row.level).toMatch(/^hsc|^class-1[12]/);
    await rememberQuestion(id, q.q.id);
    expect((await studyOf(id)).seen).toContain(q.q.id);
    expect((await cards()).some((a) => a.kind === "question" && a.q.id === q.q.id)).toBe(false);
  });

  it("pauses without losing anything", { timeout: 60_000 }, async () => {
    const { writePrefs } = await import("@/lib/prefs");
    const { learned, recordEvents } = await import("./learn");
    const { studyOf } = await import("./activity");
    const physics = async (usePaused = false) => (await learned(id, { usePaused })).profile.topics["sub:physics"];
    await recordEvents(id, [{ type: "visit", topic: "sub:physics" }]);
    const before = await physics();
    expect(before).toBeGreaterThan(0);
    // Paused: not used, nothing new learned, but still there; "never show" keeps working.
    await writePrefs(id, { learn: false });
    await recordEvents(id, [{ type: "visit", topic: "sub:physics" }, { type: "not_topic", topic: "job" }]);
    expect(await physics()).toBeUndefined();
    expect(await physics(true)).toBeCloseTo(before!, 1);
    expect((await learned(id)).profile.blocked).toContain("job");
    expect(await studyOf(id)).toMatchObject({ learn: false, results: [] });
    await writePrefs(id, { learn: true });
    expect(await physics()).toBeCloseTo(before!, 1);
  });

  it("learns words from searches and topics from the member's own profile", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { learned, recordEvents, seedTopics } = await import("./learn");
    await recordEvents(id, [{ type: "search", q: "স্কলারশিপের জন্য ielts" }]);
    const { profile } = await learned(id);
    expect(profile.topics["study-abroad"]).toBeGreaterThan(0);
    expect(profile.words?.["স্কলারশিপ"]).toBeGreaterThan(0);
    const [old] = await db.select({ bio: s.profiles.bio, goal: s.profiles.goal }).from(s.profiles).where(eq(s.profiles.userId, id));
    await db.update(s.profiles).set({ bio: "ফ্রিল্যান্সিং শিখছি", goal: "job" }).where(eq(s.profiles.userId, id));
    const about = await seedTopics(id);
    expect(about.topics).toMatchObject({ career: 2, "lvl:job": 2 });
    expect(about.topics.skills).toBeGreaterThan(0);
    await db.update(s.profiles).set(old).where(eq(s.profiles.userId, id));
  });
});
