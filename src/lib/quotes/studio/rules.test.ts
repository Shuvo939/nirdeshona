import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { STUDIO } from "@/lib/i18n/studio";

import { BACKS, FONTS, isLook, OWN, STUDIO_SIZES, TEMPLATES } from "./catalog";
import { APART, JOINED, LETTERS, passes } from "./font-test";
import { asStyle, backsFor, clean, contrast, designOf, firstDesign, fitWords, fontsFor, lineWidth, readable, snap, suitsFaith, surprise, templatesFor, wear, words } from "./rules";

describe("what the studio offers", () => {
  it("has the promised numbers, and every file is there", () => {
    const n = (k: string) => BACKS.filter((b) => b.kind === k).length;
    expect([n("plain"), n("gradient"), n("pattern"), n("paper"), n("photo")]).toEqual([12, 8, 8, 4, 10]);
    expect([FONTS.length, TEMPLATES.length, STUDIO_SIZES.length]).toEqual([12, 16, 5]);
    for (const f of FONTS) {
      if (f.file) expect(existsSync(`public/fonts/${f.file}-bengali.woff2`), f.id).toBe(true);
      if (f.file && f.latin) expect(existsSync(`public/fonts/${f.file}-latin.woff2`), f.id).toBe(true);
      expect(!!f.latin || FONTS.some((x) => x.id === f.pair && x.latin), f.id).toBe(true);
    }
    for (const b of BACKS.filter((x) => x.kind === "photo")) {
      expect(existsSync(`public/quotes/bg/${b.id}.webp`) && existsSync(`public/quotes/bg/${b.id}-small.webp`), b.id).toBe(true);
      expect(b.by && b.from, b.id).toBeTruthy();
    }
    for (const t of TEMPLATES) expect(FONTS.some((f) => f.id === t.look.font) && BACKS.some((b) => b.id === t.look.bg), t.id).toBe(true);
  });
  it("speaks both languages", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k]));
    expect(keys(STUDIO.en)).toEqual(keys(STUDIO.bn));
  });
});

describe("which design", () => {
  it("opens with one made for the topic, the same for the same quote", () => {
    for (const topic of [...new Set(TEMPLATES.flatMap((t) => t.topics))]) {
      const d = firstDesign(topic, 1234567890123456);
      expect(TEMPLATES.find((t) => t.id === d.template)!.topics).toContain(topic);
      expect(firstDesign(topic, 1234567890123456)).toEqual(d);
    }
    expect(firstDesign(null, 7).template).toBeTruthy();
  });
  it("what one person uses comes sooner", () => {
    const at = (used: Record<string, number>) => templatesFor("life", { template: used }).findIndex((t) => t.id === "wall");
    expect(at({ wall: 5 })).toBeLessThan(at({}));
    expect(fontsFor("tiro", { font: { sadia: 3 } }).slice(0, 2)).toEqual(["tiro", "sadia"]);
  });
  it("lines of faith get no people, animals or street", () => {
    let r = 0;
    const random = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    let d = firstDesign("faith", 3);
    for (let i = 0; i < 200; i++) {
      d = surprise(d, "faith", random);
      expect(suitsFaith(d.bg)).toBe(true);
    }
    expect(templatesFor("faith").every((t) => suitsFaith(t.look.bg))).toBe(true);
    expect(backsFor("faith", OWN).every(suitsFaith)).toBe(true);
    expect(wear(d, { ...d, bg: "boat" }, "faith").bg).toBe("stars8");
  });
  it("a surprise is never the same again, and never islamic elsewhere", () => {
    let d = firstDesign("love", 1);
    for (let i = 0; i < 100; i++) {
      const next = surprise(d, "love");
      expect(next.template).not.toBe(d.template);
      expect(next.template).not.toBe("noor");
      d = next;
    }
  });
});

describe("words on the picture", () => {
  const long = Array.from({ length: 90 }, (_, i) => 2 + ((i * 7) % 5));
  it("never run over, short or long, at any size asked for", () => {
    for (const w of [[3], [2, 4, 3], long])
      for (const scale of [0.5, 1, 1.6]) {
        const box = { max: 900, height: 700 };
        const f = fitWords({ w, space: 0.3, max: box.max, room: box.height, line: 1.45, cap: 140, scale, after: () => false });
        expect(f.size).toBeGreaterThan(5);
        expect(f.lines.flat()).toEqual(w.map((_, i) => i));
        expect(Math.max(...f.lines.map((l) => lineWidth(l, w, 0.3) * f.size))).toBeLessThanOrEqual(box.max + 0.5);
        expect(f.lines.length * 1.45 * f.size).toBeLessThanOrEqual(box.height + 0.5);
      }
  });
  it("stay readable on every ground", () => {
    for (const b of BACKS) expect(contrast(readable(b.fg, b.bg, 4.5), b.bg), b.id).toBeGreaterThanOrEqual(4.5);
  });
  it("verse keeps its lines, and near the middle is the middle", () => {
    expect(words("ক খ\nগ").map((w) => w.end)).toEqual([false, true, false]);
    expect([snap(12), snap(-300), snap(999)]).toEqual([0, -300, 450]);
  });
});

describe("kept styles", () => {
  it("come back the same, without what belonged to one quote", () => {
    const d = { ...designOf(TEMPLATES[3]), breaks: [1], marked: [0], scale: 120, ink: "#ffd23f" };
    const s = clean(JSON.parse(JSON.stringify(asStyle(d))));
    expect(s).toEqual({ ...d, breaks: [], marked: [] });
    expect(asStyle({ ...d, bg: OWN }).bg).not.toBe(OWN);
  });
  it("broken ones fall back to something that can be drawn", () => {
    for (const x of [null, 3, "x", { font: "<b>", bg: "nope", scale: 9999, deco: { frame: 77 }, ink: "red", size: "wide" }]) {
      const d = clean(x);
      expect(d.scale).toBeLessThanOrEqual(160);
      expect(BACKS.some((b) => b.id === d.bg)).toBe(true);
      expect(d.size).toBe("post");
      expect(d.ink).toBe("auto");
    }
  });
});

it("fonts of the admin pass only a clean test, and only known looks are counted", () => {
  const none = { missing: [], loose: [], alike: [] };
  expect([passes(null), passes(none), passes({ ...none, loose: ["ক্ত"] })]).toEqual([false, true, false]);
  expect(JOINED.length).toBeGreaterThan(150);
  expect(new Set([...LETTERS, ...JOINED]).size).toBe(LETTERS.length + JOINED.length);
  expect(APART.every(([a, b]) => a !== b)).toBe(true);
  expect(["l:t:ink", "l:f:mridul", "l:f:x-mine", "l:b:rose", "l:t:nope", "l:f:nope", "s:ink", "l:q:ink"].map(isLook)).toEqual([true, true, true, true, false, false, false, false]);
});
