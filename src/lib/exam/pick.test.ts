import { describe, expect, it } from "vitest";

import { formatPick, parsePick, pickQuery } from "./pick";

describe("exam pick cookie", () => {
  it("round-trips a level and group", () => {
    const v = formatPick("hsc", "science")!;
    expect(v).toBe("hsc~science");
    expect(parsePick(v)).toEqual({ level: "hsc", group: "science" });
    expect(pickQuery(parsePick(v)!)).toBe("level=hsc&group=science");
  });
  it("drops an unknown group and rejects junk", () => {
    expect(formatPick("class-8", "arts")).toBe("class-8");
    expect(formatPick("../x")).toBeNull();
    expect(parsePick("hsc~x")).toBeNull();
    expect(parsePick("")).toBeNull();
    expect(parsePick("<script>")).toBeNull();
  });
});
