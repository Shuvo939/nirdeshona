import { describe, expect, it } from "vitest";

import { makePass, readPass } from "./pass";
import { isSiteOpen, mayEnter, nextState, type SiteState } from "./state";

const NOW = Date.parse("2026-12-13T12:00:00Z");

describe("site switch state", () => {
  it("is open when nothing is set, open, or inside a timed opening", () => {
    expect(isSiteOpen(null, NOW)).toBe(true);
    expect(isSiteOpen({ mode: "open" }, NOW)).toBe(true);
    expect(isSiteOpen({ mode: "closed", until: "2026-12-13T13:00:00Z" }, NOW)).toBe(true);
  });

  it("is closed when closed or after a timed opening ends", () => {
    expect(isSiteOpen({ mode: "closed" }, NOW)).toBe(false);
    expect(isSiteOpen({ mode: "closed", until: "2026-12-13T11:59:00Z" }, NOW)).toBe(false);
    expect(isSiteOpen({ mode: "closed", until: "nonsense" }, NOW)).toBe(false);
  });

  it("carries the allow list and bot rule through changes", () => {
    const prev: SiteState = { mode: "open", allow: { roles: ["teacher"], users: [] }, bots: "allow" };
    expect(nextState(prev, { kind: "close" }, "u1", NOW)).toEqual({ mode: "closed", allow: prev.allow, bots: "allow", by: "u1", at: "2026-12-13T12:00:00.000Z" });
    const timed = nextState(null, { kind: "open-for", hours: 6 }, "u1", NOW);
    expect(timed).toMatchObject({ mode: "closed", until: "2026-12-13T18:00:00.000Z" });
    expect(isSiteOpen(timed, NOW)).toBe(true);
    expect(isSiteOpen(timed, NOW + 7 * 3_600_000)).toBe(false);
  });

  it("lets super admins, chosen roles and chosen people in", () => {
    const s: SiteState = { mode: "closed", allow: { roles: ["editor"], users: [{ id: "u9", email: "a@b.c", name: "A" }] } };
    expect(mayEnter(null, { id: "x", role: "super_admin" })).toBe(true);
    expect(mayEnter(s, { id: "x", role: "editor" })).toBe(true);
    expect(mayEnter(s, { id: "u9", role: "student" })).toBe(true);
    expect(mayEnter(s, { id: "x", role: "teacher" })).toBe(false);
    expect(mayEnter(null, { id: "x", role: "admin" })).toBe(false);
  });
});

describe("site pass cookie", () => {
  it("round-trips and rejects forged, altered or expired passes", async () => {
    const p = await makePass("secret-1", { id: "abc", role: "teacher" }, NOW);
    expect(await readPass("secret-1", p, NOW)).toEqual({ id: "abc", role: "teacher" });
    expect(await readPass("secret-2", p, NOW)).toBeNull();
    expect(await readPass("secret-1", p.replace("teacher", "admin"), NOW)).toBeNull();
    expect(await readPass("secret-1", p, NOW + 31 * 86_400_000)).toBeNull();
    expect(await readPass("secret-1", "junk", NOW)).toBeNull();
  });
});
