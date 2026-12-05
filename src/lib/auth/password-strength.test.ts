import { describe, expect, it } from "vitest";

import { passwordScore } from "./password-strength";

describe("passwordScore", () => {
  it("rates short, common and repeated passwords weak", () => {
    expect(passwordScore("abc12")).toBe(0);
    expect(passwordScore("password123")).toBe(0);
    expect(passwordScore("aaaaaaaaaa")).toBe(0);
    expect(passwordScore("12345678xy")).toBe(0);
  });
  it("rewards length and variety", () => {
    expect(passwordScore("sunflower")).toBe(0);
    expect(passwordScore("sunflower7")).toBe(1);
    expect(passwordScore("Sunflower7")).toBe(2);
    expect(passwordScore("Sunflower7!river")).toBe(3);
  });
});
