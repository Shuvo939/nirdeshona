import { describe, expect, it } from "vitest";

import { deliveryRate, emptyCounts, handedOver, normalEmail, problemRate, toCounts } from "./email-core";

describe("email report helpers", () => {
  it("counts known statuses only", () => {
    const c = toCounts([{ status: "sent", n: 3 }, { status: "delivered", n: 6 }, { status: "weird", n: 9 }, { status: "bounced", n: 1 }]);
    expect(c.sent).toBe(3);
    expect(handedOver(c)).toBe(10);
  });
  it("delivery rate needs delivery reports", () => {
    expect(deliveryRate({ ...emptyCounts(), sent: 10 })).toBeNull();
    expect(deliveryRate({ ...emptyCounts(), sent: 2, delivered: 6, bounced: 2 })).toBe(0.75);
    expect(deliveryRate(emptyCounts())).toBeNull();
  });
  it("problem rate", () => {
    expect(problemRate({ ...emptyCounts(), delivered: 98, bounced: 1, complained: 1 })).toBe(0.02);
    expect(problemRate(emptyCounts())).toBeNull();
  });
  it("normalises addresses", () => {
    expect(normalEmail("  Ab.C@Gmail.com ")).toBe("ab.c@gmail.com");
    expect(normalEmail("nope")).toBeNull();
    expect(normalEmail(undefined)).toBeNull();
  });
});
