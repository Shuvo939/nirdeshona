import { describe, expect, it } from "vitest";

import { avgProgress, band, plainLine, rate } from "./insights-core";

describe("insights helpers", () => {
  it("rates and bands", () => {
    expect(rate(1, 3)).toBe(33);
    expect(rate(5, 0)).toBeNull();
    expect(band(null)).toBe("none");
    expect(band(30)).toBe("bad");
    expect(band(55)).toBe("warn");
    expect(band(80)).toBe("good");
    expect(band(70, 75, 50)).toBe("warn");
  });

  it("averages course progress over students and lessons", () => {
    expect(avgProgress(6, 2, 4)).toBe(75);
    expect(avgProgress(0, 0, 4)).toBeNull();
    expect(avgProgress(3, 3, 0)).toBeNull();
  });

  it("turns a Markdown stem into one short line", () => {
    expect(plainLine("**Which** one is a [noun](x)?\n\n![img](a.png) pick")).toBe("Which one is a noun? pick");
    expect(plainLine("a".repeat(200), 10)).toBe("aaaaaaaaa…");
  });
});
