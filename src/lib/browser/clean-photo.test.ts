import { describe, expect, it } from "vitest";

import { cleanGrey, sharpness, toGrey } from "./clean-photo";

describe("cleaning a photographed page", () => {
  const w = 200;
  const h = 200;
  // A page that gets darker to the right, with dark strokes on it.
  const page = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) page[y * w + x] = (y % 20 < 3 && x % 7 < 4 ? 0.35 : 1) * (230 - x * 0.7);

  it("makes the paper white and the ink dark on both sides of a shadow", () => {
    const c = cleanGrey(page, w, h);
    const at = (x: number, y: number) => c[y * w + x];
    for (const x of [12, 187]) expect(at(x, 90)).toBeGreaterThan(225);
    for (const x of [14, 182]) expect(at(x, 81)).toBeLessThan(110);
  });
  it("tells a sharp picture from a soft one", () => {
    const soft = new Uint8ClampedArray(page.length).fill(200);
    expect(sharpness(page, w, h)).toBeGreaterThan(sharpness(soft, w, h) + 60);
  });
  it("greys by how bright a colour looks", () => {
    expect([...toGrey(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]))]).toEqual([255, 0]);
  });
});
