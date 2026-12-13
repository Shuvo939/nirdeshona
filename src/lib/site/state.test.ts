import { describe, expect, it } from "vitest";

import { isSiteOpen, nextState } from "./state";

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

  it("builds states that keep the pass", () => {
    expect(nextState({ kind: "close" }, "p", "u1", NOW)).toEqual({ mode: "closed", pass: "p", by: "u1", at: "2026-12-13T12:00:00.000Z" });
    expect(nextState({ kind: "open" }, "p", "u1", NOW).mode).toBe("open");
    const timed = nextState({ kind: "open-for", hours: 6 }, "p", "u1", NOW);
    expect(timed).toMatchObject({ mode: "closed", until: "2026-12-13T18:00:00.000Z", pass: "p" });
    expect(isSiteOpen(timed, NOW)).toBe(true);
    expect(isSiteOpen(timed, NOW + 7 * 3_600_000)).toBe(false);
  });
});
