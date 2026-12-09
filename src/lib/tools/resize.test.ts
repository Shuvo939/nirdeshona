import { describe, expect, it } from "vitest";

import { bestQuality, clampSize, placement } from "./resize";

describe("photo resizer", () => {
  it("crop fills the target and centres the overflow", () => {
    expect(placement(600, 400, 300, 300, "crop")).toEqual({ x: -75, y: 0, w: 450, h: 300 });
  });

  it("fit keeps everything visible", () => {
    expect(placement(600, 400, 300, 80, "fit")).toEqual({ x: 90, y: 0, w: 120, h: 80 });
  });

  it("finds the highest quality under the cap", async () => {
    const encode = async (q: number) => Math.round(q * 200_000); // bigger with quality
    const r = await bestQuality(encode, 100_000);
    expect(r.fits).toBe(true);
    expect(r.bytes).toBeLessThanOrEqual(100_000);
    expect(r.quality).toBeGreaterThan(0.45);
  });

  it("keeps full quality when it already fits, reports when nothing fits", async () => {
    expect(await bestQuality(async () => 10, 100)).toMatchObject({ quality: 0.95, fits: true });
    expect((await bestQuality(async () => 1_000, 100)).fits).toBe(false);
  });

  it("clamps sizes", () => {
    expect(clampSize(0)).toBe(16);
    expect(clampSize(99999)).toBe(4000);
    expect(clampSize(300.4)).toBe(300);
  });
});
