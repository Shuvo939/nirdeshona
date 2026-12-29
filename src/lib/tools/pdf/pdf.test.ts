import { describe, expect, it } from "vitest";

import { cleanName, copyPages, dropPages, emptyDesk, leaning, movePages, numberText, onAll, onPaper, paperFor, readRanges, splitPages, turnPages, uprightMatrix, type Item, type Page } from "./model";
import { firstStep, toRgba, unfilter } from "./shrink";

const pages: Page[] = Array.from({ length: 6 }, (_, i) => ({ id: "abcdef"[i], src: "s", n: i, turn: 0, w: 595, h: 842 }));
const ids = (p: Page[]) => p.map((x) => x.id).join("");
const set = (s: string) => new Set(s);

describe("arranging pages", () => {
  it("moves one or several, keeping their order", () => {
    expect(ids(movePages(pages, set("a"), 3))).toBe("bcadef");
    expect(ids(movePages(pages, set("ce"), 0))).toBe("ceabdf");
    expect(ids(movePages(pages, set("ac"), 6))).toBe("bdefac");
    expect(movePages(pages, set("c"), 2)).toBe(pages);
    expect(movePages(pages, set("c"), 3)).toBe(pages);
  });
  it("turns, copies and drops", () => {
    const t = turnPages(turnPages(pages, set("b"), 270), set("b"), 270);
    expect(t.map((p) => p.turn)).toEqual([0, 180, 0, 0, 0, 0]);
    expect(copyPages(pages, set("b")).map((p) => p.n)).toEqual([0, 1, 1, 2, 3, 4, 5]);
    expect(new Set(copyPages(pages, set("ab")).map((p) => p.id)).size).toBe(8);
    expect(ids(dropPages(pages, set("af")))).toBe("bcde");
  });
});

describe("splitting", () => {
  it("reads ranges the way people write them", () => {
    expect(readRanges("1-3, 5", 6)).toEqual([[0, 1, 2], [4]]);
    expect(readRanges("১ থেকে ২। ৫-", 6)).toEqual([[0, 1], [4, 5]]);
    expect(readRanges("3–1", 6)).toEqual([[2, 1, 0]]);
    for (const bad of ["", "0", "7", "2-9", "x", "1-2-3"]) expect(readRanges(bad, 6), bad).toBeNull();
  });
  it("gives one file a page, every few pages or a range", () => {
    expect(splitPages(pages, { by: "each" })!.length).toBe(6);
    expect(splitPages(pages, { by: "every", n: 4 })!.map(ids)).toEqual(["abcd", "ef"]);
    expect(splitPages(pages, { by: "ranges", text: "2-3,6" })!.map(ids)).toEqual(["bc", "f"]);
  });
});

describe("what is written on pages", () => {
  const n = { ...emptyDesk("bn").numbers, on: true };
  it("page numbers: a cover without one, Bangla digits, of how many", () => {
    expect([0, 1, 11].map((i) => numberText({ ...n, skip: 1 }, i, 12))).toEqual([null, "১", "১১"]);
    expect(numberText({ ...n, form: "of", skip: 2 }, 2, 12)).toBe("১ / ১০");
    expect(numberText({ ...n, form: "page", digits: "en", from: 5 }, 1, 12)).toBe("Page 6");
    expect(numberText({ ...n, on: false }, 1, 12)).toBeNull();
  });
  it("stands upright on pages that are stored lying down", () => {
    const box = { x: 10, y: 20, w: 600, h: 800 };
    const put = (r: number, x: number, y: number) => {
      const [a, b, c, d, e, f] = uprightMatrix(box, r);
      return [a * x + c * y + e, b * x + d * y + f];
    };
    // The reader's lower left corner, and a point to the right of it.
    expect([put(0, 0, 0), put(0, 5, 0)]).toEqual([[10, 20], [15, 20]]);
    expect([put(90, 0, 0), put(90, 5, 0)]).toEqual([[610, 20], [610, 25]]);
    expect([put(180, 0, 0), put(180, 5, 0)]).toEqual([[610, 820], [605, 820]]);
    expect([put(270, 0, 0), put(270, 5, 0)]).toEqual([[10, 820], [10, 815]]);
    // Its upper right corner stays on the page.
    expect(put(90, 800, 600)).toEqual([10, 820]);
  });
});

describe("pictures on paper", () => {
  it("whole, in the middle, on a sheet turned its way", () => {
    expect(paperFor("a4", 400, 300)).toEqual({ w: 841.89, h: 595.28 });
    expect(paperFor("fit", 1500, 3000)).toEqual({ w: 595, h: 1190 });
    expect(onPaper(100, 200, 600, 800, 0)).toEqual({ x: 100, y: 0, w: 400, h: 800 });
  });
  it("a file name that every system takes", () => {
    expect([cleanName('সনদ: ১/২.pdf'), cleanName("  ")]).toEqual(["সনদ- ১-২", "document"]);
  });
});

describe("making it lighter", () => {
  it("starts at the step that should fit", () => {
    expect(firstStep(10_000, 9_000, [0.8, 0.5, 0.2], 6_000)).toBe(1);
    expect(firstStep(10_000, 9_000, [0.8, 0.5, 0.2], 500)).toBe(2);
    expect(firstStep(10_000, 9_000, [0.8, 0.5], 20_000)).toBe(0);
  });
  it("reads photos kept with every kind of row filter", () => {
    const [w, h] = [4, 5];
    const px = Uint8Array.from({ length: w * h * 3 }, (_, i) => (i * 37 + (i % 7) * 11) % 256);
    const row = w * 3;
    const packed: number[] = [];
    for (let y = 0; y < h; y++) {
      packed.push(y); // none, left, above, both, Paeth
      for (let x = 0; x < row; x++) {
        const a = x >= 3 ? px[y * row + x - 3] : 0;
        const b = y ? px[(y - 1) * row + x] : 0;
        const c = x >= 3 && y ? px[(y - 1) * row + x - 3] : 0;
        const p = a + b - c;
        const near = [a, b, c].reduce((m, v) => (Math.abs(p - v) < Math.abs(p - m) ? v : m));
        packed.push((px[y * row + x] - [0, a, b, (a + b) >> 1, near][y] + 512) % 256);
      }
    }
    expect(unfilter(Uint8Array.from(packed), w, h, 3)).toEqual(px);
    expect(unfilter(Uint8Array.from(packed.slice(1)), w, h, 3)).toBeNull();
    expect([...toRgba(Uint8Array.from([7, 9]), 2, 1, 1)!]).toEqual([7, 7, 7, 255, 9, 9, 9, 255]);
  });
});

describe("what is put on a page", () => {
  const item: Item = { id: "i", data: "data:x", ratio: 0.5, x: 0.2, y: 0.1, size: 0.3, rot: 0 };
  const one = [{ ...pages[0], items: [item] }];
  it("goes round with the page and comes back to its place", () => {
    const [p] = turnPages(one, set("a"), 90);
    expect(p.items![0]).toMatchObject({ x: 0.9, y: 0.2, rot: 90 });
    const [back] = turnPages([p], set("a"), 270);
    expect(back.items![0].x).toBeCloseTo(0.2);
    expect(back.items![0].y).toBeCloseTo(0.1);
    expect(back.items![0].rot).toBe(0);
  });
  it("goes on every page once", () => {
    const all = onAll([...one, ...pages.slice(1)], item);
    expect(all.map((p) => p.items?.length)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(onAll(all, item).map((p) => p.items?.length)).toEqual([1, 1, 1, 1, 1, 1]);
  });
  it("keeps its middle whichever way it leans", () => {
    expect(leaning(50, 50, 20, 10, 0)).toEqual({ x: 40, y: 45 });
    // A quarter turn with the clock: it starts at the upper left.
    const q = leaning(50, 50, 20, 10, -90);
    expect(q.x).toBeCloseTo(45);
    expect(q.y).toBeCloseTo(60);
  });
});
