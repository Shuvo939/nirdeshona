import { describe, expect, it } from "vitest";

import { contrast, ink } from "./color";
import { docxFiles, pictureSize } from "./docx";
import { fitting, magic } from "./magic";
import { levelOf, newDoc, newSection, parseDoc, type Doc } from "./model";
import { paginate } from "./pages";
import { strokePath } from "./pen";
import { newExtras, newStyle, parseExtras, parseStyle } from "./style";
import { dress, lookOf, templatesFor } from "./templates";
import { sample } from "./words";

const back = (d: Doc) => parseDoc(JSON.parse(JSON.stringify(d)))!;
const part = (d: Doc, name: string) => String(docxFiles(d).find((f) => f.name === name)?.data ?? "");
/** One pixel. */
const DOT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("a look of its own", () => {
  it("comes back as it was saved, for the page, the head, the foot and one section", () => {
    const d = sample(newDoc("cv", "bn"));
    d.look = { ...d.look, back: "#0f172a", deco: "dots", col: 120, top: { ...d.look.top, align: "right", back: "#ffeedd" }, bottom: { ...d.look.bottom, middle: "own", text: "x" }, sign: { ...d.look.sign, side: "left" } };
    d.sections[1].style = { ...newStyle(), back: "#eeeeff", font: "tiro", box: "left", fresh: true };
    expect(back(d).look).toEqual(d.look);
    expect(back(d).sections[1].style).toEqual(d.sections[1].style);
  });
  it("makes harmless what cannot be, and keeps nothing where nothing was changed", () => {
    expect(parseStyle({ color: "red;}", back: "url(x)", size: 9000, font: "x", gap: "1" })).toEqual({ ...newStyle(), size: 150 });
    expect(parseStyle({})).toBeUndefined();
    expect(parseStyle(newStyle())).toBeUndefined();
    expect(parseExtras({})).toEqual(newExtras());
    expect(parseExtras({ deco: "x", top: "x", bottom: { left: "x", text: 5 }, ring: 999 })).toEqual({ ...newExtras(), ring: 20 });
  });
  it("another template lets go of the page's own changes but not of the foot, the photo or a section's look", () => {
    const d = newDoc("cv", "bn");
    d.look = { ...d.look, back: "#000000", head: "card", ratio: "tall", bottom: { ...d.look.bottom, line: true } };
    expect(lookOf(d).head).toBe("card");
    d.look = dress(d.look, "solid");
    expect(d.look).toMatchObject({ template: "solid", back: "", head: "", ratio: "tall", bottom: { line: true } });
  });
  it("the name finds a place when its column is taken away", () => {
    const d = newDoc("cv", "bn");
    for (const t of templatesFor("cv")) {
      d.look = { ...dress(d.look, t.id), side: "none" };
      expect(lookOf(d).head).not.toBe("side");
    }
  });
  it("words stay readable on a dark paper as on a white one", () => {
    for (const on of ["#ffffff", "#0f172a", "#fde68a", "#7f1d1d", "#777777", "#808080"]) for (const c of ["#111827", "#ffff00", "#1d4ed8", "#ffffff"]) expect(contrast(ink(c, on), on), `${c} on ${on}`).toBeGreaterThan(4.3);
  });
});

describe("the magic wand", () => {
  it("puts looks made for the work first and gives the same order each time", () => {
    const d = sample(newDoc("cv", "bn"));
    d.person.headline = "শিক্ষক";
    expect(fitting(d)[0].id).toBe("teacher");
    d.person.headline = "Software developer";
    expect(fitting(d)[0].id).toBe("developer");
    expect(fitting(d).map((t) => t.id)).toEqual(fitting(d).map((t) => t.id));
  });
  it("shows every look once before any comes again, then in another colour, and touches no word", () => {
    const d = sample(newDoc("cv", "bn"));
    const n = templatesFor("cv").length;
    const looks = Array.from({ length: n + 1 }, (_, i) => magic(d, i));
    expect(new Set(looks.slice(0, n).map((l) => l.template)).size).toBe(n);
    expect(looks[n].template).toBe(looks[0].template);
    expect(looks[n].color).not.toBe("");
  });
});

it("reads how good one is at something from the word itself", () => {
  expect(levelOf("Excel 80%")).toEqual({ name: "Excel", level: 0.8 });
  expect(levelOf("ইংরেজি (৪/৫)")).toEqual({ name: "ইংরেজি", level: 0.8 });
  for (const x of ["Excel", "HTML5", "80%", "Word 7/5", "Office 2019"]) expect(levelOf(x)).toEqual({ name: x, level: null });
});
it("a part that asks for it begins on a new page, except when it is first anyway", () => {
  expect(paginate([{ height: 10, fresh: true }, { height: 10 }, { height: 10, fresh: true }], 100, 100)).toEqual([[0, 1], [2]]);
});
it("draws a line, a dot and nothing", () => {
  expect(strokePath([], 4)).toBe("");
  expect(strokePath([{ x: 1, y: 1, t: 0, p: null }], 4)).toMatch(/^M/);
  const line = strokePath(Array.from({ length: 20 }, (_, i) => ({ x: i * 5, y: i, t: i * 8, p: i % 2 ? 0.5 : null })), 4);
  expect(line).not.toMatch(/NaN|Infinity/);
});

describe("Word gets the look too", () => {
  it("colours, breaks and lines of one section, the page's colour and the foot", () => {
    const d = sample(newDoc("cv", "en"));
    const s = d.sections.find((x) => x.type === "education")!;
    s.style = { ...newStyle(), back: "#e0f2fe", box: "left", fresh: true, align: "center" };
    d.look = { ...d.look, back: "#0f172a", foot: "all", bottom: { ...d.look.bottom, middle: "phone" } };
    const xml = part(d, "word/document.xml");
    expect(xml).toContain('<w:background w:color="0F172A"/>');
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(1);
    expect(xml).toContain('w:fill="E0F2FE"');
    expect(part(d, "word/footer1.xml")).toMatch(/01700-000000.*NUMPAGES/);
  });
  it("the signature stands over its line; without one there is no empty picture", () => {
    const d = sample(newDoc("cv", "en"));
    if (!d.sections.some((s) => s.kind === "sign")) d.sections.push(newSection("declaration", "en"));
    expect(part(d, "word/document.xml")).not.toContain("rIdSign");
    d.person.sign = DOT;
    expect(part(d, "word/document.xml")).toContain('r:embed="rIdSign"');
    expect(part(d, "word/_rels/document.xml.rels")).toContain("media/sign.png");
    expect(part(d, "[Content_Types].xml").match(/Extension="png"/g)).toHaveLength(1);
    d.person.photo = DOT;
    expect(part(d, "[Content_Types].xml").match(/Extension="png"/g)).toHaveLength(1);
  });
  it("knows a picture's size", () => expect(pictureSize(DOT.split(",")[1])).toEqual({ w: 1, h: 1 }));
});
