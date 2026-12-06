import { describe, expect, it } from "vitest";

import { budgetBlock } from "./budget";

describe("budgetBlock", () => {
  it("always lets sign-in mail through", () => {
    expect(budgetBlock("critical", { day: 99, month: 2999 }, "free")).toBeNull();
  });
  it("holds other mail back once the daily reserve is reached on the free plan", () => {
    expect(budgetBlock("normal", { day: 79, month: 10 }, "free")).toBeNull();
    expect(budgetBlock("normal", { day: 80, month: 10 }, "free")).toMatch(/daily/);
    expect(budgetBlock(undefined, { day: 10, month: 2700 }, "free")).toMatch(/monthly/);
  });
  it("has no daily cap on paid plans", () => {
    expect(budgetBlock("normal", { day: 5000, month: 10 }, "pro")).toBeNull();
    expect(budgetBlock("normal", { day: 10, month: 49_700 }, "pro")).toMatch(/monthly/);
  });
});
