import { describe, expect, it } from "vitest";

import { findPage, flatSize, flatten, inOrder, projection, sharpen, through, type Pt, type Quad } from "./scan";

const [w, h] = [240, 320];
const real: Quad = [{ x: 0.2, y: 0.12 }, { x: 0.85, y: 0.18 }, { x: 0.92, y: 0.86 }, { x: 0.1, y: 0.8 }];
const inside = (p: Pt, q: Quad) => q.every((a, i) => {
  const b = q[(i + 1) % 4];
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0;
});
/** A light page with lines of dark letters on a desk, a shadow running over both. */
function photo(q: Quad, desk = 70): Uint8ClampedArray {
  const g = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = { x: x / w, y: y / h };
      const on = inside(p, q);
      const ink = on && y % 12 < 4 && x % 9 < 6 && p.x > 0.3 && p.x < 0.75;
      g[y * w + x] = (on ? (ink ? 60 : 225) : desk + ((x * 7 + y * 13) % 11)) * (1 - 0.25 * p.x);
    }
  return g;
}

describe("scanning a page", () => {
  it("finds a slanted page with its letters, on a dark desk", () => {
    const q = findPage(photo(real), w, h)!;
    q.forEach((p, i) => {
      expect(Math.abs(p.x - real[i].x), `x${i}`).toBeLessThan(0.025);
      expect(Math.abs(p.y - real[i].y), `y${i}`).toBeLessThan(0.025);
    });
  });
  it("sets the corners right on the edge, a hair inside", () => {
    const off = real.map((p, i) => ({ x: p.x + [-0.01, 0.012, 0.01, -0.012][i], y: p.y + [-0.012, -0.008, 0.012, 0.01][i] })) as Quad;
    sharpen(off, photo(real), w, h).forEach((p, i) => {
      expect(Math.abs(p.x - real[i].x), `x${i}`).toBeLessThan(0.01);
      expect(Math.abs(p.y - real[i].y), `y${i}`).toBeLessThan(0.01);
    });
  });
  it("says so when there is no page to tell from its surroundings", () => {
    expect(findPage(new Uint8ClampedArray(w * h).fill(200), w, h)).toBeNull();
    expect(findPage(photo([{ x: 0.4, y: 0.4 }, { x: 0.5, y: 0.4 }, { x: 0.5, y: 0.5 }, { x: 0.4, y: 0.5 }]), w, h)).toBeNull();
  });
  it("puts corners in order whichever way they come", () => {
    expect(inOrder([real[2], real[0], real[3], real[1]])).toEqual(real);
  });
  it("carries the corners of the flat page onto the corners in the photo", () => {
    const m = projection(real);
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => {
      expect(through(m, u, v).x).toBeCloseTo(real[i].x, 6);
      expect(through(m, u, v).y).toBeCloseTo(real[i].y, 6);
    });
  });
  it("pulls a page flat: a mark at its middle comes to the middle", () => {
    const mid = through(projection(real), 0.5, 0.5);
    const px = new Uint8ClampedArray(w * h * 4).fill(255);
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) px.fill(0, ((Math.round(mid.y * h) + y) * w + Math.round(mid.x * w) + x) * 4, ((Math.round(mid.y * h) + y) * w + Math.round(mid.x * w) + x) * 4 + 3);
    const flat = flatten(px, w, h, real, 100, 140);
    expect(flat[(70 * 100 + 50) * 4]).toBeLessThan(40);
    expect(flat[(10 * 100 + 10) * 4]).toBe(255);
  });
  it("makes nearly A4 exactly A4, and leaves a receipt long", () => {
    const box = (x: number, y: number): Quad => [{ x: 0, y: 0 }, { x, y: 0 }, { x, y }, { x: 0, y }];
    const a = flatSize(box(0.7, 0.95), 1000, 1000);
    expect(a.h / a.w).toBeCloseTo(1.414, 2);
    expect(flatSize(box(0.2, 0.9), 1000, 1000)).toEqual({ w: 200, h: 900 });
    expect(Math.max(...Object.values(flatSize(box(1, 1), 5000, 5000)))).toBe(2000);
  });
});
