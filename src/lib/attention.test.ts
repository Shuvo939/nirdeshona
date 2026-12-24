import { describe, expect, it } from "vitest";

import { inFocus, isFlinging, requiredMs, visibleShare } from "./attention";

const vh = 800;
const box = (top: number, height: number) => ({ top, bottom: top + height, height });

describe("attention", () => {
  it("measures how much of a card is on screen", () => {
    expect(visibleShare(box(0, 400), vh)).toEqual({ ofItem: 1, ofScreen: 0.5 });
    expect(visibleShare(box(600, 400), vh).ofItem).toBe(0.5);
    expect(visibleShare(box(900, 400), vh).ofItem).toBe(0);
  });

  it("a card is in focus when mostly visible, or when a tall card fills the screen", () => {
    expect(inFocus(box(100, 300), vh)).toBe(true);
    expect(inFocus(box(700, 300), vh)).toBe(false); // only a third peeks in at the bottom
    expect(inFocus(box(-1500, 3000), vh)).toBe(true); // tall post covering the screen
    expect(inFocus(box(-280, 300), vh)).toBe(false); // a sliver left at the top edge
  });

  it("fast scrolling is not reading", () => {
    expect(isFlinging(1200, 500, vh)).toBe(true);
    expect(isFlinging(100, 500, vh)).toBe(false);
    expect(isFlinging(0, 0, vh)).toBe(false);
  });

  it("longer text needs longer, within 1.5–4 s", () => {
    expect(requiredMs(0)).toBe(5000);
    expect(requiredMs(200)).toBe(8000);
    expect(requiredMs(5000)).toBe(15_000);
  });
});
