import { describe, expect, it } from "vitest";

import { budgetAlert } from "./budget";

describe("budgetAlert", () => {
  it("stays quiet under the warning line", () => {
    expect(budgetAlert(42.5)).toBeNull();
    expect(budgetAlert(74.99)).toBeNull();
  });
  it("warns from $75 and asks for a review from $100", () => {
    expect(budgetAlert(75)?.tone).toBe("warn");
    expect(budgetAlert(99.99)?.tone).toBe("warn");
    expect(budgetAlert(100)?.tone).toBe("danger");
    expect(budgetAlert(180)?.text).toContain("$180.00");
  });
  it("ignores a missing estimate", () => {
    expect(budgetAlert(Number.NaN)).toBeNull();
  });
});
