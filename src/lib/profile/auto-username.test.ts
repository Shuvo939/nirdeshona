import { describe, expect, it } from "vitest";

import { pickUsername, usernameBase } from "./auto-username";

describe("auto username", () => {
  it("comes from the name", () => {
    expect(usernameBase("Jahidul Haque Shuvo")).toBe("jahidul.haque.shuvo");
    expect(usernameBase("  Nirdeshona Inc. ")).toBe("nirdeshona.inc");
    expect(usernameBase("José  Müller")).toBe("jose.muller");
  });
  it("falls back to the e-mail, then to member", () => {
    expect(usernameBase("তাসনিম জাহান", "tasnim_99@example.com")).toBe("tasnim.99");
    expect(usernameBase("তাসনিম", null)).toBe("member");
    expect(usernameBase("Al")).toBe("al.bd");
  });
  it("adds a number when taken, skips reserved", () => {
    expect(pickUsername("shuvo", new Set(["shuvo", "shuvo2"]))).toBe("shuvo3");
    expect(pickUsername("admin", new Set())).toBe("admin2");
  });
});
