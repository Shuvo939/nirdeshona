import { describe, expect, it } from "vitest";

import { formatDuration, humanDuration } from "./format";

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
