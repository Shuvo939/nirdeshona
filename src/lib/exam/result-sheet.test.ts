import { describe, expect, it } from "vitest";

import { paginate, sheetFileName } from "./result-sheet";

const rows = (n: number) => Array.from({ length: n }, (_, i) => [String(i + 1)]);

describe("result sheet", () => {
  it("puts everything on one page when it fits, even an empty list", () => {
    expect(paginate([])).toMatchObject([{ index: 0, total: 1, rows: [], first: true }]);
    expect(paginate(rows(22))).toHaveLength(1);
  });

  it("fills the first page, then the shorter-header pages", () => {
    const pages = paginate(rows(85), 24, 30);
    expect(pages.map((p) => p.rows.length)).toEqual([24, 30, 30, 1]);
    expect(pages.every((p) => p.total === 4)).toBe(true);
    expect(pages[3].rows[0]).toEqual(["85"]);
    expect(pages.filter((p) => p.first)).toHaveLength(1);
  });

  it("makes file names safe but keeps Bangla", () => {
    expect(sheetFileName("গণিত অলিম্পিয়াড ২০২৬: চূড়ান্ত/পর্ব", "merit")).toBe("গণিত-অলিম্পিয়াড-২০২৬-চূড়ান্ত-পর্ব-merit");
    expect(sheetFileName("***", "results")).toBe("results-results");
  });
});
