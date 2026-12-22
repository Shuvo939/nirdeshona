import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/community/notify", () => ({ notify: vi.fn(async () => {}) }));

const run = process.env.ITEST === "1";

describe.skipIf(!run)("people follows (db)", async () => {
  const { db } = await import("@/lib/db");
  const { userBlocks, users } = await import("@/lib/db/schema");
  const { followCounts, isFollowingUser, toggleFollowUser } = await import("./follows");
  const { notify } = await import("@/lib/community/notify");
  const ids = ["fol-a", "fol-b", "fol-c"];

  beforeAll(async () => {
    await db.delete(users).where(inArray(users.id, ids));
    await db.insert(users).values(ids.map((id) => ({ id, name: id, email: `${id}@example.test`, emailVerified: true })));
  });
  afterAll(async () => {
    await db.delete(users).where(inArray(users.id, ids));
  });

  it("follows, counts, notifies once and unfollows", async () => {
    expect(await toggleFollowUser({ id: "fol-a", name: "A" }, "fol-b")).toEqual({ ok: true, following: true });
    expect(await isFollowingUser("fol-a", "fol-b")).toBe(true);
    expect(await followCounts("fol-b")).toEqual({ followers: 1, following: 0 });
    expect(await followCounts("fol-a")).toEqual({ followers: 0, following: 1 });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(vi.mocked(notify).mock.calls[0][2]).toEqual({ email: false });
    expect(await toggleFollowUser({ id: "fol-a", name: "A" }, "fol-b")).toEqual({ ok: true, following: false });
    expect(await followCounts("fol-b")).toEqual({ followers: 0, following: 0 });
  });

  it("refuses self, missing and blocked", async () => {
    expect(await toggleFollowUser({ id: "fol-a", name: "A" }, "fol-a")).toEqual({ ok: false, error: "self" });
    expect(await toggleFollowUser({ id: "fol-a", name: "A" }, "nobody-here")).toEqual({ ok: false, error: "missing" });
    await db.insert(userBlocks).values({ blockerId: "fol-c", blockedId: "fol-a" });
    expect(await toggleFollowUser({ id: "fol-a", name: "A" }, "fol-c")).toEqual({ ok: false, error: "blocked" });
    await db.delete(userBlocks).where(eq(userBlocks.blockerId, "fol-c"));
  });
});
