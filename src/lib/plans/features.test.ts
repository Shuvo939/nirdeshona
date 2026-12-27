import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { FEATURE_KEYS, FEATURES, isFeature, periodKey } from "./features";

describe("periodKey", () => {
  // 2026-12-09 19:30 UTC is already 10 December 01:30 in Dhaka.
  const late = Date.UTC(2026, 11, 9, 19, 30);
  it("uses the Bangladesh calendar day", () => {
    expect(periodKey("day", late)).toBe("2026-12-10");
    expect(periodKey("day", Date.UTC(2026, 11, 9, 17, 59))).toBe("2026-12-09");
  });
  it("months and totals", () => {
    expect(periodKey("month", Date.UTC(2026, 11, 31, 18, 1))).toBe("2027-01");
    expect(periodKey("total", late)).toBe("all");
  });
});

describe("features", () => {
  it("custom quizzes keep the old free limit", () => {
    expect(FEATURES["exam.custom"]).toMatchObject({ period: "day", free: 30, live: true });
    expect(isFeature("exam.custom")).toBe(true);
    expect(isFeature("nope")).toBe(false);
  });
});

describe("Pro plan limits", () => {
  // A plan without a row for a feature gets the free limit, so a new AI feature must come with a migration for the Pro plans.
  it("every live AI feature has a row for the pro-% plans in the migrations", () => {
    const dir = join(process.cwd(), "drizzle");
    const seeds = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .flatMap((f) => readFileSync(join(dir, f), "utf8").split(";"))
      .filter((q) => /INSERT INTO "plan_features"/i.test(q) && /LIKE 'pro-%'/i.test(q))
      .join("\n");
    const missing = FEATURE_KEYS.filter((k) => k.startsWith("ai.") && FEATURES[k].live && !seeds.includes(`('${k}',`));
    expect(missing).toEqual([]);
  });
});
