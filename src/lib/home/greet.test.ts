import { describe, expect, it } from "vitest";

import { greet } from "./greet";

const M = { morning: "m", noon: "n", afternoon: "a", evening: "e", night: "x" };
// Bangladesh is UTC+6: 04:00 there is 22:00 UTC the day before.
const at = (h: number) => Date.UTC(2026, 11, 19, (h - 6 + 24) % 24, 0);

describe("greet", () => {
  it("uses Bangladesh time and has a night case", () => {
    expect(greet(M, at(4))).toBe("x");
    expect(greet(M, at(7))).toBe("m");
    expect(greet(M, at(13))).toBe("n");
    expect(greet(M, at(16))).toBe("a");
    expect(greet(M, at(19))).toBe("e");
    expect(greet(M, at(23))).toBe("x");
  });
});
