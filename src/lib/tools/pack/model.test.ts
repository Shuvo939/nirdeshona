import { describe, expect, it } from "vitest";

import { carryOver, isReady, newPack, parsePacks, problemsOf, readWant, refreshPack, wantText, zipNames, type FileInfo, type FromCircular, type Pack } from "./model";

const jpg = (over: Partial<FileInfo> = {}): FileInfo => ({ name: "a.jpg", type: "image/jpeg", bytes: 60_000, w: 300, h: 300, at: 1, ...over });
const from: FromCircular = { slug: "x", kind: "job", name: "নিয়োগ", until: "2027-01-10", applyUrl: "https://a.bd", papers: { photo: { w: 400, h: 400, maxKb: 200 }, more: ["অভিজ্ঞতার সনদ"] } };

describe("sizes as offices write them", () => {
  it.each([
    ["300x300, 100 KB", { w: 300, h: 300, maxKb: 100 }],
    ["৩০০ × ৮০ পিক্সেল, ৬০ কেবি", { w: 300, h: 80, maxKb: 60 }],
    ["300 px X 300 px 20-50KB", { w: 300, h: 300, minKb: 20, maxKb: 50 }],
    ["2 MB", { maxKb: 2000 }],
    ["1,024 KB", { maxKb: 1024 }],
    ["1-2 mb", { minKb: 1000, maxKb: 2000 }],
  ])("%s", (s, want) => expect(readWant(s)).toEqual(want));
  it("nothing that is a size gives nothing", () => {
    for (const s of ["", "two photos", "300", "9x9"]) expect(readWant(s)).toBeNull();
  });
  it("reads back what it writes", () => {
    for (const w of [{ w: 300, h: 80, maxKb: 60 }, { minKb: 10, maxKb: 50 }, { w: 600, h: 600 }]) expect(readWant(wantText(w))).toEqual(w);
  });
});

describe("the pack", () => {
  it("asks for what the kind of application needs, with the usual sizes", () => {
    expect(newPack("job", "a").items.map((i) => i.kind)).toEqual(["photo", "sign", "cv", "letter", "certs"]);
    expect(newPack("admission", "a").items.map((i) => i.kind)).toEqual(["photo", "sign", "certs"]);
    expect(newPack("job", "a").items[0]).toMatchObject({ want: { w: 300, h: 300, maxKb: 100 }, by: "usual" });
  });
  it("a circular's own sizes and papers come first, and follow its corrections", () => {
    const p = newPack("job", "", from);
    expect(p).toMatchObject({ name: "নিয়োগ", until: "2027-01-10" });
    expect(p.items[0]).toMatchObject({ want: { w: 400, h: 400, maxKb: 200 }, by: "circular" });
    expect(p.items.at(-1)).toMatchObject({ kind: "other", name: "অভিজ্ঞতার সনদ" });
    const later = refreshPack(p, { ...from, until: "2027-01-20", papers: { photo: { w: 300, h: 300 } } });
    expect(later.until).toBe("2027-01-20");
    expect(later.items[0].want).toEqual({ w: 300, h: 300 });
    p.items[0].by = "own";
    expect(refreshPack(p, { ...from, papers: { photo: { w: 1, h: 1 } } }).items[0].want.w).toBe(400);
  });
  it("says what a form would refuse", () => {
    const [photo, sign, cv] = newPack("job", "a").items;
    expect(problemsOf(photo, jpg())).toEqual([]);
    expect(problemsOf(photo, jpg({ bytes: 102_400 }))).toEqual([]);
    expect(problemsOf(photo, jpg({ bytes: 102_401 }))).toEqual(["big"]);
    expect(problemsOf(photo, jpg({ type: "image/png" }))).toEqual(["type"]);
    expect(problemsOf(sign, jpg())).toEqual(["side"]);
    expect(problemsOf({ kind: "photo", want: { minKb: 70 } }, jpg())).toEqual(["small"]);
    expect(problemsOf(cv, { name: "cv.pdf", type: "application/pdf", bytes: 9e5, at: 1 })).toEqual([]);
    expect(isReady({ ...photo, file: jpg() })).toBe(true);
    expect(isReady(photo)).toBe(false);
  });
  it("a new pack takes what fits from the last one, but never a letter", () => {
    const old = newPack("job", "a");
    old.items = old.items.map((i) => ({ ...i, file: i.kind === "photo" ? jpg() : { name: "x.pdf", type: "application/pdf", bytes: 5, at: 1 } }));
    expect(carryOver(newPack("job", "b"), [old]).map((c) => c.item.kind)).toEqual(["photo", "cv", "certs"]);
    expect(carryOver(newPack("job", "", from), [old]).map((c) => c.item.kind)).toEqual(["cv", "certs"]);
  });
  it("gives each file in the ZIP a plain name of its own", () => {
    const p = newPack("job", "", { ...from, papers: { more: ["a/b: c", "a/b: c", ".."] } });
    const names = [...zipNames(p.items.map((i) => ({ ...i, file: jpg() }))).values()];
    expect(names).toEqual(["photo.jpg", "signature.jpg", "cv.jpg", "application.jpg", "certificates.jpg", "a b c.jpg", "a b c-2.jpg", "file.jpg"]);
  });
  it("broken or strange storage does no harm", () => {
    expect(parsePacks("x")).toEqual([]);
    expect(parsePacks([null, { id: "a" }, { id: "a", items: [{ id: "i", kind: "bomb" }], applyUrl: "javascript:alert(1)", until: 5 }])).toMatchObject([{ id: "a", items: [], applyUrl: "", until: "" }]);
    const p: Pack = newPack("job", "a", from);
    expect(parsePacks(JSON.parse(JSON.stringify([p])))).toEqual([p]);
  });
});
