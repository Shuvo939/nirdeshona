import { describe, expect, it } from "vitest";

import { contrast, DOTS, draw, EYES, fileNames, FRAMES, hole, payload, PLAIN, PRESETS, readCode, readList, type Matrix } from "./qr";

const m: Matrix = { size: 29, on: (x, y) => (x * 7 + y * 3) % 5 < 2 };

describe("what a code holds", () => {
  it("writes what phones understand", () => {
    expect(payload("link", { url: "nirdeshona.com" })).toBe("https://nirdeshona.com");
    expect(payload("link", { url: "http://a.b/c" })).toBe("http://a.b/c");
    expect(payload("phone", { phone: "০১৭১২-৩৪৫৬৭৮" })).toBe("tel:+8801712345678");
    expect(payload("whatsapp", { phone: "01712345678", text: "হ্যালো ভাই" })).toBe(`https://wa.me/8801712345678?text=${encodeURIComponent("হ্যালো ভাই")}`);
    expect(payload("wifi", { ssid: "My;Home", pass: 'a"b\\c', sec: "WPA" })).toBe('WIFI:T:WPA;S:My\\;Home;P:a\\"b\\\\c;;');
    expect(payload("wifi", { ssid: "Cafe", sec: "nopass" })).toBe("WIFI:T:nopass;S:Cafe;;");
    expect(payload("email", { mail: "a@b.c", subject: "x y" })).toBe("mailto:a@b.c?subject=x%20y");
    expect(payload("event", { name: "সভা", from: "2027-01-05T10:30" })).toContain("DTSTART:20270105T103000");
  });
  it("nothing while something needed is missing", () => {
    for (const k of ["link", "text", "wifi", "contact", "phone", "whatsapp", "sms", "email", "place", "event"] as const) expect(payload(k, {}), k).toBe("");
  });
  it("reads back what it wrote", () => {
    const back = (k: Parameters<typeof payload>[0], f: Record<string, string>) => readCode(payload(k, f));
    expect(back("wifi", { ssid: "My;Home", pass: 'a"b\\c', sec: "WPA" }).fields).toEqual({ ssid: "My;Home", pass: 'a"b\\c', sec: "WPA" });
    expect(back("contact", { name: "দিশা হক", phone: "01712345678", mail: "disha@example.com", address: "মিরপুর, ঢাকা" }).fields).toMatchObject({ name: "দিশা হক", phone: "+8801712345678", mail: "disha@example.com", address: "মিরপুর, ঢাকা" });
    expect(back("sms", { phone: "01712345678", text: "ok" }).fields).toEqual({ phone: "+8801712345678", text: "ok" });
    expect(back("event", { name: "সভা", from: "2027-01-05T10:30", place: "ঢাকা" }).fields).toMatchObject({ name: "সভা", from: "05/01/2027 10:30", place: "ঢাকা" });
  });
  it("offers to open only what is safe to open", () => {
    expect(readCode("javascript:alert(1)")).toMatchObject({ kind: "text", open: "" });
    expect(readCode("data:text/html,x").open).toBe("");
    expect(readCode("https://a.b/c").open).toBe("https://a.b/c");
  });
});

describe("the drawing", () => {
  it("every look is a sound SVG", () => {
    for (const dots of DOTS) for (const eyes of EYES) for (const frame of FRAMES) {
      const d = draw(m, { ...PLAIN, dots, eyes, frame, label: "স্ক্যান করুন" });
      expect(d.svg).toMatch(/^<svg [^>]+>.*<\/svg>$/);
      expect(d.svg).not.toMatch(/NaN|undefined/);
      expect(!!d.words).toBe(frame !== "none");
    }
  });
  it("words and colours can't bring markup in", () => {
    const d = draw(m, { ...PLAIN, frame: "below", label: "<script>", ink: '"/><script>', logo: '"><script>' });
    expect(d.svg).not.toContain("<script>");
  });
  it("the picture's place stays small enough to be made up for", () => {
    for (const n of [21, 25, 33, 57, 177]) {
      const h = hole(n, { ...PLAIN, logo: "x", logoSize: 0.26 });
      expect(h % 2).toBe(1);
      expect((h * h) / (n * n)).toBeLessThan(0.115);
    }
    expect(hole(29, PLAIN)).toBe(0);
  });
  it("ready looks keep dark dots on light paper", () => {
    for (const p of PRESETS) {
      const l = { ...PLAIN, ...p.look };
      for (const c of [l.ink, l.ink2 || l.ink, l.eye || l.ink]) expect(contrast(c, l.paper), p.id).toBeGreaterThan(4.5);
    }
  });
});

describe("many at once", () => {
  it("reads lines, CSV and pasted cells", () => {
    expect(readList("https://a.b/?x=1,2\nদোকান, https://c.d\n\n\"Haque, Disha\",\"ID \"\"7\"\"\"\nরুম ১\tওয়াইফাই")).toEqual([
      { name: "1", text: "https://a.b/?x=1,2" },
      { name: "দোকান", text: "https://c.d" },
      { name: "Haque, Disha", text: 'ID "7"' },
      { name: "রুম ১", text: "ওয়াইফাই" },
    ]);
  });
  it("gives each file a name of its own", () => {
    expect(fileNames([{ name: "a/b", text: "" }, { name: "a b", text: "" }, { name: "", text: "" }])).toEqual(["a b", "a b (2)", "qr"]);
  });
});
