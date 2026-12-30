import { describe, expect, it } from "vitest";

import { crc32, zip } from "@/lib/browser/zip";

import { advice } from "./advice";
import { docxFiles } from "./docx";
import { EXTRA, fromOldCv, hasWords, isBlank, move, newDoc, newSection, parseDoc, shownSections, type DocKind } from "./model";
import { paginate, type Block } from "./pages";
import { marginSet, sheetOf } from "./paper";
import { accountShelfKey, dropDoc, keepDoc, mergeCloud, nextTitle, openDoc, putDoc, readShelf, SHELF_KEY, writeShelf } from "./store";
import { TEMPLATES, templateOf, templatesFor } from "./templates";
import { sample } from "./words";

const KINDS: DocKind[] = ["cv", "biodata", "letter"];
const store = (o: Record<string, unknown>) => (k: string) => (k in o ? JSON.stringify(o[k]) : null);

describe("documents", () => {
  it("come back from storage just as they were", () => {
    for (const kind of KINDS)
      for (const lang of ["bn", "en"] as const) {
        const d = sample(newDoc(kind, lang));
        expect(parseDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
      }
  });
  it("make garbage harmless", () => {
    for (const x of [null, 5, "x", [], {}, { kind: "poem" }]) expect(parseDoc(x)).toBeNull();
    const d = parseDoc({ kind: "cv", person: { photo: "javascript:alert(1)", name: 5 }, sections: [{ type: "constructor" }, { type: "skills", kind: "facts", text: "a" }, { type: "custom", kind: "sign" }], look: { color: "red", size: 900, gap: "x", font: "comic" } })!;
    expect(d.person).toMatchObject({ photo: "", name: "" });
    expect(d.sections.map((s) => s.kind)).toEqual(["tags", "text"]);
    expect(d.look).toMatchObject({ color: "", size: 135, gap: 100, font: "" });
  });
  it("start blank, whatever is filled in for everyone", () => {
    for (const kind of KINDS) expect(isBlank(newDoc(kind, "bn"))).toBe(true);
    expect(isBlank({ ...newDoc("letter", "bn"), letter: { ...newDoc("letter", "bn").letter, date: "আজ", hello: "জনাব,", bye: "বিনীত," } })).toBe(true);
    expect(shownSections(newDoc("cv", "bn"))).toEqual([]);
  });
  it("move entries without losing any", () => {
    expect(move([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
    expect(move([1, 2, 3, 4], 3, 0)).toEqual([4, 1, 2, 3]);
    expect(move([1, 2], 0, 5)).toEqual([1, 2]);
  });
});

describe("the CV of before the studio", () => {
  const old = { lang: "bn", name: "রাফি", headline: "হিসাবরক্ষক", phone: "১", email: "a@b.c", address: "ঢাকা", photo: "data:image/jpeg;base64,abcd", objective: "উদ্দেশ্য", education: [{ degree: "এসএসসি", institute: "স্কুল", year: "২০২০", result: "৫" }], experience: [{ role: "কর্মী", org: "দোকান", period: "২০২১", details: "ক\nখ" }], skills: "এক, দুই", languages: "বাংলা", personal: { father: "বাবা", mother: "মা", dob: "জন্ম", nationality: "বাংলাদেশি", religion: "ধর্ম" }, references: Array.from({ length: 23 }, (_, i) => `রেফ${i + 1}`).join("\n") };
  it("keeps every word", () => {
    const text = JSON.stringify(fromOldCv(old));
    for (const w of ["রাফি", "হিসাবরক্ষক", "a@b.c", "ঢাকা", "base64,abcd", "উদ্দেশ্য", "এসএসসি", "স্কুল", "২০২০", "কর্মী", "দোকান", "ক\\nখ", "এক, দুই", "বাবা", "মা", "জন্ম", "বাংলাদেশি", "ধর্ম", "রেফ1", "রেফ23"]) expect(text, w).toContain(w);
  });
  it("is taken over once, then the shelf is what counts", () => {
    const first = readShelf(store({ "nd.cv.v1": old }));
    expect(first.docs).toHaveLength(1);
    expect(readShelf(store({ "nd.cv.v1": old, [SHELF_KEY]: { open: {}, docs: [] } })).docs).toEqual([]);
    expect(readShelf(store({ "nd.cv.v1": { name: "" } })).docs).toEqual([]);
    expect(readShelf(() => "{oops").docs).toEqual([]);
  });
});

describe("the shelf", () => {
  it("opens the last one of its kind; a letter starts with who is known", () => {
    const cv = { ...sample(newDoc("cv", "en")), at: 5 };
    let shelf = putDoc({ open: {}, docs: [], kept: [] }, cv);
    expect(openDoc(shelf, "cv", "bn").id).toBe(cv.id);
    const letter = openDoc(shelf, "letter", "bn");
    expect(letter).toMatchObject({ kind: "letter", lang: "en", person: { name: "Rahim Uddin" } });
    expect(openDoc(shelf, "biodata", "bn").person.name).toBe("");
    const second = newDoc("cv", "bn");
    shelf = putDoc(shelf, second);
    expect(shelf.docs).toHaveLength(2);
    shelf = dropDoc(shelf, second.id);
    expect(openDoc(shelf, "cv", "bn").id).toBe(cv.id);
  });
});

describe("kept in the account", () => {
  const doc = (id: string, at: number, name = id, photo = "") => {
    const d = newDoc("cv", "bn");
    return { ...d, id, at, person: { ...d.person, name, photo } };
  };
  const shelf = { open: { cv: "aaaa" }, docs: [doc("aaaa", 5), doc("bbbb", 5)], kept: ["aaaa"] };
  it("lies under the account's key, so another person on the phone never sees it", () => {
    const saved = writeShelf(shelf, "u1");
    const get = (k: string) => saved[k] ?? null;
    expect(saved[SHELF_KEY]).not.toContain("aaaa\",\"kind");
    expect(readShelf(get, "u1")).toMatchObject({ kept: ["aaaa"], open: { cv: "aaaa" } });
    expect(readShelf(get, "u1").docs).toHaveLength(2);
    expect(readShelf(get, "u2").docs.map((d) => d.id)).toEqual(["bbbb"]);
    expect(readShelf(get).docs.map((d) => d.id)).toEqual(["bbbb"]);
    expect(saved[accountShelfKey("u1")]).toContain("aaaa");
  });
  it("the later copy wins, the photo stays on the device, what is new goes up", () => {
    const here = { ...shelf, docs: [doc("aaaa", 5, "old", "data:image/jpeg;base64,abcd"), doc("bbbb", 5)] };
    const r = mergeCloud(here, [{ id: "aaaa", at: 9, doc: doc("aaaa", 9, "new") }, { id: "cccc", at: 3, doc: doc("cccc", 3) }]);
    expect(r.shelf.docs.find((d) => d.id === "aaaa")!.person).toMatchObject({ name: "new", photo: "data:image/jpeg;base64,abcd" });
    expect(r.shelf.kept).toEqual(["aaaa", "cccc"]);
    expect(r.send).toEqual([]);
    expect(mergeCloud(here, [{ id: "aaaa", at: 2, doc: doc("aaaa", 2) }]).send.map((d) => d.id)).toEqual(["aaaa"]);
  });
  it("one removed elsewhere goes, unless it was written on here since", () => {
    expect(mergeCloud(shelf, [{ id: "aaaa", at: 9, doc: null }]).shelf.docs.map((d) => d.id)).toEqual(["bbbb"]);
    const later = mergeCloud(shelf, [{ id: "aaaa", at: 2, doc: null }, { id: "bbbb", at: 99, doc: null }]);
    expect(later.shelf).toMatchObject({ kept: [], docs: [{ id: "aaaa" }, { id: "bbbb" }] });
    expect(later.send).toEqual([]);
    expect(keepDoc(shelf, "bbbb", true).kept).toEqual(["aaaa", "bbbb"]);
  });
});

describe("templates", () => {
  it("are forty and more for a CV, ten for a biodata, eight for a letter, each with a name of its own and a colour dark enough for white words", () => {
    expect(templatesFor("cv").length).toBeGreaterThanOrEqual(40);
    expect(templatesFor("biodata").length).toBeGreaterThanOrEqual(10);
    expect(templatesFor("letter").length).toBeGreaterThanOrEqual(8);
    // Really different: no two are built alike, whatever their colours.
    const built = TEMPLATES.map((t) => JSON.stringify([t.for, t.side, t.fill, t.head, t.mark, t.hang, t.list, t.table, t.lined, t.border, t.tags]));
    expect(new Set(built).size).toBe(built.length);
    for (const t of TEMPLATES) if (t.head === "side") expect(t.side, t.id).not.toBe("none");
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(t.color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05), t.id).toBeGreaterThan(4.5);
    }
  });
  it("one that is gone or of another kind falls back to the first", () => {
    expect(templateOf("nothing", "cv").id).toBe("classic");
    expect(templateOf("classic", "biodata").id).toBe("border");
  });
});

describe("pages", () => {
  const h = (height: number, more: Partial<Block> = {}): Block => ({ height, ...more });
  it("fill one after another, and nothing is lost", () => {
    expect(paginate([h(40), h(40), h(40), h(40)], 100, 100)).toEqual([[0, 1], [2, 3]]);
    expect(paginate([], 100, 100)).toEqual([[]]);
  });
  it("keep a heading with what it is about", () => {
    expect(paginate([h(80), h(10, { keep: true }), h(30)], 100, 100)).toEqual([[0], [1, 2]]);
  });
  it("drop the space above the first block of a page", () => {
    expect(paginate([h(90), h(110, { above: 20 }), h(10)], 100, 100)).toEqual([[0], [1, 2]]);
  });
  it("never stop on something taller than a page, or on a chain of headings", () => {
    expect(paginate([h(500), h(10)], 100, 100)).toEqual([[0], [1]]);
    const chain = paginate(Array.from({ length: 9 }, () => h(30, { keep: true })), 100, 100);
    expect(chain.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it("give the first page less room when the name takes some", () => {
    expect(paginate([h(50), h(50), h(50)], 60, 100)).toEqual([[0], [1, 2]]);
  });
});

describe("advice", () => {
  it("rises as the CV fills up", () => {
    const empty = newDoc("cv", "bn");
    const full = sample(empty);
    expect(advice(empty, 1).percent).toBeLessThan(30);
    expect(advice(full, 1)).toEqual({ tips: [], percent: 100 });
    expect(advice(full, 3).tips).toEqual([{ id: "pages", part: "person" }]);
  });
  it("points at the place, and does not ask for what was taken away", () => {
    const d = sample(newDoc("cv", "en"));
    const job = d.sections.find((s) => s.type === "experience")!;
    expect(advice({ ...d, sections: d.sections.map((s) => (s === job ? { ...s, items: [{ ...s.items[0], details: "" }] } : s)) }, 1).tips).toEqual([{ id: "details", part: job.id }]);
    expect(advice({ ...d, sections: d.sections.filter((s) => s !== job) }, 1).tips).toEqual([]);
    expect(advice({ ...d, person: { ...d.person, email: "cute.king@example.com" } }, 1).tips[0].id).toBe("emailOdd");
  });
  it("knows letters and biodata", () => {
    expect(advice(sample(newDoc("letter", "bn")), 1).percent).toBe(100);
    expect(advice(sample(newDoc("biodata", "bn")), 1).tips.map((t) => t.id)).toEqual(["photo"]);
  });
});

describe("zip and Word", () => {
  it("knows the usual check value", () => expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926));
  it("writes a file with every entry in its place", () => {
    const z = Buffer.from(zip([{ name: "ক.txt", data: "বাংলা" }, { name: "b/c.bin", data: new Uint8Array([1, 2, 3]) }]));
    expect(z.readUInt32LE(0)).toBe(0x04034b50);
    const end = z.length - 22;
    expect(z.readUInt32LE(end)).toBe(0x06054b50);
    expect(z.readUInt16LE(end + 10)).toBe(2);
    const dir = z.readUInt32LE(end + 16);
    expect(z.readUInt32LE(dir)).toBe(0x02014b50);
    expect(dir + z.readUInt32LE(end + 12)).toBe(end);
  });
  it("puts all of a document into Word, with odd characters made safe", () => {
    for (const kind of KINDS)
      for (const t of templatesFor(kind)) {
        const d = sample(newDoc(kind, "bn"));
        for (const type of kind === "letter" ? [] : EXTRA[kind]) d.sections.push({ ...newSection(type, "bn"), text: "x", items: [{ title: "<b>&\u0007", place: "", time: "", result: "", details: "" }] });
        d.look.template = t.id;
        const xml = String(docxFiles(d).find((f) => f.name === "word/document.xml")!.data);
        expect(xml).toContain("রহিম উদ্দিন");
        expect(xml).not.toMatch(/<b>|\u0007/);
        const open = xml.match(/<w:p>/g)!.length;
        expect(xml.match(/<\/w:p>/g)!.length).toBe(open);
        for (const s of d.sections.filter(hasWords)) if (s.kind === "facts") for (const f of s.facts) if (f.value) expect(xml).toContain(f.value);
      }
  });
});

describe("the paper", () => {
  it("is A4 for every new file and for those from before there was a choice", () => {
    const old = JSON.parse(JSON.stringify(newDoc("cv", "bn")));
    for (const k of ["paper", "own", "margin", "photo", "photoSize", "foot"]) delete old.look[k];
    expect(parseDoc(old)!.look).toEqual(newDoc("cv", "bn").look);
    expect(sheetOf(parseDoc(old)!.look)).toEqual({ w: 210, h: 297 });
  });
  it("takes no size or margin that cannot be", () => {
    const look = (l: object) => parseDoc({ kind: "cv", look: l })!.look;
    expect(look({ paper: "a0", own: [5, 9000], margin: { top: 1, right: 99, bottom: 20, left: 20.04 } })).toMatchObject({ paper: "a4", own: [100, 594], margin: { top: 5, right: 50, bottom: 20, left: 20 } });
    expect(look({ margin: { top: 10 } }).margin).toBeNull();
  });
  it("knows the ready margins", () => {
    expect([marginSet(null), marginSet({ top: 19, right: 19, bottom: 19, left: 19 }), marginSet({ top: 19, right: 19, bottom: 19, left: 20 })]).toEqual(["usual", "normal", "own"]);
  });
  it("goes into Word with its size, margins and page number", () => {
    const d = sample(newDoc("cv", "en"));
    d.look = { ...d.look, paper: "letter", margin: { top: 25.4, right: 12.7, bottom: 25.4, left: 50 }, foot: "all" };
    const files = docxFiles(d);
    const xml = String(files.find((f) => f.name === "word/document.xml")!.data);
    expect(xml).toContain('<w:pgSz w:w="12240" w:h="15840"/>');
    expect(xml).toContain('w:top="1440" w:right="720" w:bottom="1440" w:left="2835"');
    expect(files.some((f) => f.name === "word/footer1.xml")).toBe(true);
  });
});

describe("names of new files", () => {
  it("never two alike", () => {
    const num = String;
    let shelf = putDoc({ open: {}, docs: [], kept: [] }, newDoc("cv", "bn"));
    expect(nextTitle({ open: {}, docs: [], kept: [] }, "cv", "CV", num)).toBe("");
    shelf = putDoc(shelf, { ...newDoc("cv", "bn"), title: nextTitle(shelf, "cv", "CV", num) });
    shelf = dropDoc(shelf, shelf.docs[1].id);
    expect(nextTitle(shelf, "cv", "CV", num)).toBe("CV 3");
    expect(nextTitle(shelf, "letter", "Letter", num)).toBe("");
  });
});
