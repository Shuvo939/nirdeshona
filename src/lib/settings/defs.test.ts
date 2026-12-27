import { describe, expect, it } from "vitest";

import { POINTS } from "@/lib/points/rules";

import { AI_BUDGET_FEATURES, clampSetting, pointWeights, resolveSettings, SETTING_KEYS, SETTINGS } from "./defs";

describe("site settings", () => {
  it("defaults match the old constants", () => {
    const v = resolveSettings([]);
    expect(v["messages.newPerDay"]).toBe(15);
    expect(v["messages.unansweredMax"]).toBe(3);
    expect(v["comments.per10min"]).toBe(8);
    expect(v["contact.perDay"]).toBe(3);
    expect(pointWeights(v)).toEqual(POINTS);
  });

  it("stored values override, are clamped and unknown keys are ignored", () => {
    const v = resolveSettings([
      { key: "messages.newPerDay", value: 30 },
      { key: "messages.unansweredMax", value: 9999 },
      { key: "points.reply", value: -4 },
      { key: "nope", value: 1 },
    ]);
    expect(v["messages.newPerDay"]).toBe(30);
    expect(v["messages.unansweredMax"]).toBe(SETTINGS["messages.unansweredMax"].max);
    expect(v["points.reply"]).toBe(0);
    expect(Object.keys(v)).toHaveLength(SETTING_KEYS.length);
  });

  it("clamps form input", () => {
    expect(clampSetting("contact.perDay", "7.6")).toBe(8);
    expect(clampSetting("contact.perDay", "abc")).toBe(3);
    expect(clampSetting("contact.perDay", 0)).toBe(1);
  });

  it("every default sits inside its range", () => {
    for (const k of SETTING_KEYS) {
      const d = SETTINGS[k];
      expect(d.def, k).toBeGreaterThanOrEqual(d.min);
      expect(d.def, k).toBeLessThanOrEqual(d.max);
    }
  });
});

describe("AI budget settings", () => {
  it("defaults to no cap and knows its features", async () => {
    const { resolveSettings, isAiBudgetFeature } = await import("./defs");
    const v = resolveSettings([]);
    // No site-wide limit unless the owner sets one.
    for (const f of AI_BUDGET_FEATURES) expect(v[`ai.${f}`], f).toBe(0);
    expect(v["ai.monthUsd"]).toBe(0);
    expect(resolveSettings([{ key: "ai.translation", value: -5 }])["ai.translation"]).toBe(0);
    expect(isAiBudgetFeature("grading")).toBe(true);
    expect(isAiBudgetFeature("autopilot")).toBe(false);
  });
});
