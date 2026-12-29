import { describe, expect, it } from "vitest";

import { firstChoice, toPreset } from "@/components/tools/photo/state";

import { bestFace, matteSize } from "./face";
import { inkBox, inkOnly } from "./ink";
import { bestUnder, padTo, setDpi } from "./kb";
import { boxMean, cutOut, onlyPeople } from "./matte";
import { mmPx, PRESETS, presetOf } from "./presets";
import { layout, PAPERS } from "./print-sheet";
import { clampView, coverView, cropView, faceView, headNow, moveView, place, pointAt, spans, turnBox, wholeView, type View } from "./view";

const near = (a: number, b: number, d = 6) => expect(a).toBeCloseTo(b, d);
const photo = { w: 1200, h: 1600 };
const square = { w: 300, h: 300 };

/** Where a point of the photo lands in the frame, done with `place` itself. */
function lands(v: View, p: { w: number; h: number }, frame: { w: number; h: number }, x: number, y: number) {
  let m = [1, 0, 0, 1, 0, 0];
  const by = (n: number[]) => (m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]);
  place({ translate: (a, b) => void by([1, 0, 0, 1, a, b]), rotate: (t) => void by([Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]), scale: (a, b) => void by([a, 0, 0, b, 0, 0]) }, v, p, frame);
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
}

describe("the frame on a photo", () => {
  it("covers the frame from the middle, or shows the whole photo", () => {
    expect(coverView(photo, square)).toMatchObject({ x: 0.5, y: 0.5, span: 1 });
    near(wholeView(photo, square).span, 4 / 3);
    near(coverView({ w: 1600, h: 1200 }, square).span, 0.75);
    expect(lands(coverView(photo, square), photo, square, 600, 800)).toEqual({ x: 150, y: 150 });
  });
  it("leaves no bare edge, tilted or not", () => {
    for (const tilt of [0, 7, -15])
      for (const turn of [0, 1, 2, 3] as const) {
        const v = clampView({ x: 0, y: 1, span: spans(turn % 2 ? { w: 1600, h: 1200 } : photo, square, tilt).cover * 0.8, turn, tilt }, photo, square);
        for (const [X, Y] of [[0, 0], [300, 0], [0, 300], [300, 300]]) {
          const p = pointAt(v, photo, square, X, Y);
          expect(p.x).toBeGreaterThan(-0.01);
          expect(p.x).toBeLessThan(1200.01);
          expect(p.y).toBeGreaterThan(-0.01);
          expect(p.y).toBeLessThan(1600.01);
          // And the way back is the way there.
          const q = lands(v, photo, square, p.x, p.y);
          near(q.x, X, 4);
          near(q.y, Y, 4);
        }
      }
  });
  it("follows the finger", () => {
    const v = { ...coverView(photo, square), span: 0.5 };
    const before = pointAt(v, photo, square, 100, 100);
    const after = pointAt(moveView(v, 30, 20, 300, photo, square), photo, square, 130, 120);
    near(after.x, before.x, 4);
    near(after.y, before.y, 4);
  });
  it("puts the head where the rule wants it, also on a photo that lies on its side", () => {
    const face = { x: 0.4, y: 0.3, w: 0.2, h: 0.2 };
    const head = { size: 0.6, top: 0.1 };
    const v = faceView(face, photo, square, head);
    near(lands(v, photo, square, 600, 800).y, 300 * 0.7, 4); // the chin
    near(lands(v, photo, square, 600, 416).y, 300 * 0.1, 4); // the hair
    near(lands(v, photo, square, 600, 416).x, 150, 4);
    const lying = { w: 1600, h: 1200 };
    const back = turnBox(face, 3);
    const u = faceView(back, lying, square, head, { turn: 1, tilt: 0 });
    near(u.span, v.span);
    near(u.y, v.y);
    expect(turnBox(turnBox(face, 1), 3).x).toBeCloseTo(face.x);
  });
});

describe("sizes", () => {
  it("official sizes", () => {
    expect(presetOf("job")).toMatchObject({ w: 300, h: 300, maxKb: 100 });
    expect(presetOf("sign")).toMatchObject({ w: 300, h: 80, maxKb: 60 });
    expect(presetOf("us")).toMatchObject({ w: 600, h: 600, maxKb: 240 });
    const india = presetOf("india")!;
    expect(india.w).toBe(india.h);
    expect(india.w >= 350 && india.w <= 1000 && india.minKb === 10 && india.maxKb === 300).toBe(true);
    expect([mmPx(25.4), mmPx(35), mmPx(45)]).toEqual([300, 413, 531]);
    for (const p of PRESETS) if (p.source) expect(p.source.url).toMatch(/^https:/);
  });
  it("as good as it can be under the limit", async () => {
    const size = async (q: number, s: number) => Math.round(400_000 * q * s * s);
    const r = await bestUnder(size, 100_000);
    expect(r).toMatchObject({ fits: true, scale: 1 });
    expect(r.bytes).toBeGreaterThan(94_000);
    expect(await bestUnder(size, 900_000)).toMatchObject({ quality: 0.95, fits: true });
    expect((await bestUnder(size, 10_000)).fits).toBe(false);
    const small = await bestUnder(size, 10_000, true);
    expect(small.fits && small.bytes <= 10_000 && small.scale < 1 && small.bytes > 6000).toBe(true);
  });
  it("300 dpi and the least size are written into the JPEG, the picture untouched", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xdb, 1, 2, 3]);
    expect([...setDpi(jpeg, 300).slice(13, 18)]).toEqual([1, 1, 44, 1, 44]);
    const long = padTo(jpeg, 70_000);
    expect(long.length).toBeGreaterThanOrEqual(70_000);
    expect(long.length).toBeLessThan(70_010);
    expect([...long.slice(0, 20)]).toEqual([...jpeg.slice(0, 20)]);
    expect([...long.slice(-5)]).toEqual([0xff, 0xdb, 1, 2, 3]);
    let at = 20;
    while (long[at + 1] === 0xfe) at += 2 + (long[at + 2] << 8) + long[at + 3];
    expect(long[at + 1]).toBe(0xdb);
    expect(padTo(jpeg, 10)).toBe(jpeg);
  });
  it("photos on paper: none over the edge, none over another", () => {
    for (const paper of PAPERS)
      for (const p of PRESETS.filter((x) => x.mm && x.key !== "epassportChild")) {
        const l = layout(paper, p.mm!);
        expect(l.most).toBeGreaterThan(1);
        l.spots.forEach((s, i) => {
          expect(s.x >= 3.9 && s.y >= 3.9 && s.x + p.mm![0] <= l.w - 3.9 && s.y + p.mm![1] <= l.h - 3.9).toBe(true);
          for (const o of l.spots.slice(0, i)) expect(Math.abs(o.x - s.x) >= p.mm![0] || Math.abs(o.y - s.y) >= p.mm![1]).toBe(true);
        });
      }
    expect(layout(PAPERS[0], [35, 45]).most).toBe(30);
    expect(layout(PAPERS[1], [35, 45], 4).spots).toHaveLength(4);
  });
});

describe("pictures", () => {
  it("the biggest sure face, and sizes the model takes", () => {
    expect(bestFace([0.9, 0.1, 0.1, 0.9, 0.05, 0.95], [0, 0, 1, 1, 0.1, 0.1, 0.5, 0.5, 0.8, 0.8, 0.9, 0.9])).toEqual({ x: 0.1, y: 0.1, w: 0.4, h: 0.4 });
    expect(bestFace([0.9, 0.1], [0, 0, 1, 1])).toBeNull();
    expect(matteSize(3000, 4000)).toEqual({ w: 512, h: 672 });
    const s = matteSize(100, 5000);
    expect(s.w % 32 || s.h % 32).toBe(0);
    expect(s.h).toBeLessThanOrEqual(1024);
  });
  it("a square mean", () => {
    expect([...boxMean(new Float32Array([0, 3, 0, 0, 0, 0, 0, 0, 0]), 3, 3, 1)].map((v) => +v.toFixed(3))).toEqual([0.75, 0.5, 0.75, 0.5, 0.333, 0.5, 0, 0, 0]);
  });
  it("the cut leaves the person whole, the wall gone, and no pale line between", () => {
    // A dark person on the right half of a white wall, the edge a mixture of both.
    const [W, H, w, h] = [128, 128, 64, 64];
    const draw = (n: number, m: number) => {
      const px = new Uint8ClampedArray(n * m * 4);
      for (let i = 0; i < n * m; i++) {
        const x = (i % n) / n;
        const a = Math.min(1, Math.max(0, (x - 0.47) / 0.06));
        px.set([255 - 215 * a, 255 - 215 * a, 255 - 215 * a, 255], i * 4);
      }
      return px;
    };
    const big = draw(W, H);
    const small = draw(w, h);
    const alpha = Uint8ClampedArray.from({ length: w * h }, (_, i) => Math.min(1, Math.max(0, ((i % w) / w - 0.47) / 0.06)) * 255);
    cutOut(big, W, H, small, alpha, w, h);
    const at = (x: number) => [...big.slice((64 * W + x) * 4, (64 * W + x) * 4 + 4)];
    expect(at(10)[3]).toBe(0);
    expect(at(110)).toEqual([40, 40, 40, 255]);
    for (let x = 58; x < 70; x++) if (at(x)[3] > 60) expect(at(x)[0]).toBeLessThan(110);
  });
  it("a signature on grey paper becomes ink alone, cut to its box", () => {
    const [w, h] = [200, 100];
    const px = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [i % w, Math.floor(i / w)];
      const shade = 200 - x * 0.3; // a shadow from one side
      const ink = x > 60 && x < 140 && Math.abs(y - 50) < 3;
      px.set(ink ? [30, 40, 120, 255] : [shade, shade, shade, 255], i * 4);
    }
    inkOnly(px, w, h, "black");
    expect(px[(50 * w + 100) * 4 + 3]).toBe(255);
    expect(px[(10 * w + 180) * 4 + 3]).toBe(0);
    expect(px[(50 * w + 100) * 4 + 2]).toBe(14);
    const b = inkBox(px, w, h)!;
    expect(b.x).toBeGreaterThan(50);
    expect(b.x + b.w).toBeLessThan(150);
    expect(b.h).toBeLessThan(20);
    expect(inkBox(new Uint8ClampedArray(w * h * 4), w, h)).toBeNull();
  });
});

describe("cutting and measuring", () => {
  const face = { x: 0.35, y: 0.3, w: 0.3, h: 0.25 };
  it("a cut keeps what was under it, tilted or turned", () => {
    for (const v of [coverView(photo, square), { ...coverView(photo, square, { turn: 1, tilt: 8 }), span: 0.5 }]) {
      const cut = { x: 40, y: 60, w: 160, h: 100 };
      const { view, frame } = cropView(v, photo, square, cut);
      expect(frame).toEqual({ w: 160, h: 100 });
      const [a, b] = [pointAt(v, photo, square, 40, 60), pointAt(view, photo, frame, 0, 0)];
      near(a.x, b.x, 4);
      near(a.y, b.y, 4);
    }
  });
  it("the head stands where the rule asks", () => {
    const p = presetOf("passport")!;
    const frame = { w: p.w, h: p.h };
    const now = headNow(face, faceView(face, photo, frame, p.head!, { turn: 0, tilt: 0 }, true), photo, frame);
    near(now.size, p.head!.size, 4);
    near(now.top, p.head!.top, 4);
    near(now.off, 0, 4);
  });
  it("every preset opens at its own size, and an own size goes back to the whole photo", () => {
    for (const p of PRESETS) {
      const c = toPreset(firstChoice("resize", photo), p.key, photo, face);
      expect([c.preset, c.frame, c.maxKb]).toEqual([p.key, { w: p.w, h: p.h }, p.maxKb ?? null]);
      expect(toPreset(c, "keep", photo, face).frame).toEqual(photo);
    }
    expect(firstChoice("background", photo)).toMatchObject({ frame: photo, bg: "#ffffff" });
    expect(firstChoice("signature", photo).frame).toEqual({ w: 300, h: 80 });
  });
});

it("a flag beside the person goes, a second person and soft hair stay", () => {
  const [w, h] = [60, 40];
  const a = new Float32Array(w * h);
  const box = (x: number, y: number, bw: number, bh: number, v: number) => {
    for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) a[j * w + i] = Math.max(v, a[j * w + i]);
  };
  box(4, 9, 14, 31, 0.2); // soft edge round the first person
  box(5, 10, 12, 30, 1);
  box(24, 20, 8, 20, 1); // a second, smaller one
  box(44, 9, 6, 6, 0.2);
  box(45, 10, 4, 4, 1); // the flag
  onlyPeople(a, w, h);
  expect([a[20 * w + 10], a[20 * w + 4], a[30 * w + 26], a[12 * w + 46], a[9 * w + 44]].map((v) => Math.round(v * 10))).toEqual([10, 2, 10, 0, 0]);
});
