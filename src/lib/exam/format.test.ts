import { describe, expect, it } from "vitest";

import { formatDuration, humanDuration, shortDuration } from "./format";

describe("durations", () => {
  it("formats clock style", () => {
    expect(formatDuration(65_000)).toBe("1:05");
    expect(formatDuration(3_725_000)).toBe("1:02:05");
  });
  it("formats words in both languages", () => {
    expect(humanDuration(200_000, "bn")).toBe("৩ মিনিট ২০ সেকেন্ড");
    expect(humanDuration(45_000, "en")).toBe("45 s");
  });
});

describe("shortDuration", () => {
  it("is compact in both languages", () => {
    expect(shortDuration(81_000, "bn")).toBe("১ মি ২১ সে");
    expect(shortDuration(90_000, "en")).toBe("1 min 30 sec");
    expect(shortDuration(45_000, "en")).toBe("45 sec");
    expect(shortDuration(0, "bn")).toBe("০ সে");
    expect(shortDuration(3_720_000, "en")).toBe("1 hr 2 min");
  });
});
