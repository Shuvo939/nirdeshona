import { describe, expect, it } from "vitest";

import { normalizeUsername, profileHref, usernameProblem } from "./link";

describe("usernames", () => {
  it("normalises input", () => {
    expect(normalizeUsername("  @Shuvo_939 ")).toBe("shuvo_939");
  });
  it("accepts good names", () => {
    for (const n of ["shuvo", "jahid.haque", "a_b", "abc123"]) expect(usernameProblem(n)).toBeNull();
  });
  it("rejects bad shapes", () => {
    expect(usernameProblem("ab")).toBe("short");
    expect(usernameProblem("a".repeat(31))).toBe("long");
    expect(usernameProblem("_abc")).toBe("chars");
    expect(usernameProblem("abc.")).toBe("chars");
    expect(usernameProblem("a..b")).toBe("chars");
    expect(usernameProblem("শুভ")).toBe("chars");
    expect(usernameProblem("with-dash")).toBe("chars");
  });
  it("reserves system names and id-like strings", () => {
    expect(usernameProblem("admin")).toBe("reserved");
    expect(usernameProblem("a1b2c3d4e5f6a7b8c9d0e1f2a3")).toBe("reserved");
  });
  it("links by username, falling back to the id", () => {
    expect(profileHref("bn", { id: "x1", username: "shuvo" })).toBe("/bn/u/shuvo");
    expect(profileHref("en", { id: "x1", username: null })).toBe("/en/u/x1");
  });
});
