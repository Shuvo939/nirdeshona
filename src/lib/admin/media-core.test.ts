import { describe, expect, it } from "vitest";

import { clampCrop, folderOf, formatBytes, initialCrop, MB, storageLevel } from "./media-core";

describe("storageLevel", () => {
  it("never warns at 0", () => {
    expect(storageLevel(50 * 1024 ** 3, 0)).toEqual({ bytes: 50 * 1024 ** 3, limitBytes: 0, pct: 0, over: false });
  });
  it("reports the share of the alert and flags crossing it", () => {
    expect(storageLevel(500 * MB, 1000)).toMatchObject({ pct: 50, over: false });
    expect(storageLevel(1000 * MB, 1000)).toMatchObject({ pct: 100, over: true });
  });
});

describe("formatBytes / folderOf", () => {
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(3 * MB)).toBe("3.0 MB");
  });
  it("reads the top folder", () => {
    expect(folderOf("articles/2026/12/a.webp")).toBe("articles");
  });
});

describe("crop boxes", () => {
  it("starts with the largest centred box of the ratio", () => {
    expect(initialCrop(1600, 900, 1)).toEqual({ x: 350, y: 0, w: 900, h: 900 });
    expect(initialCrop(800, 600, null)).toEqual({ x: 0, y: 0, w: 800, h: 600 });
    expect(initialCrop(1000, 1000, 16 / 9)).toEqual({ x: 0, y: 219, w: 1000, h: 563 });
  });
  it("keeps the box inside the image", () => {
    expect(clampCrop({ x: 900, y: -20, w: 300, h: 300 }, 1000, 800, null)).toEqual({ x: 700, y: 0, w: 300, h: 300 });
  });
  it("holds the ratio and shrinks to fit", () => {
    expect(clampCrop({ x: 0, y: 0, w: 1000, h: 10 }, 1000, 400, 1)).toEqual({ x: 0, y: 0, w: 400, h: 400 });
  });
  it("respects the minimum size", () => {
    expect(clampCrop({ x: 5, y: 5, w: 2, h: 2 }, 100, 100, null)).toEqual({ x: 5, y: 5, w: 16, h: 16 });
  });
});
