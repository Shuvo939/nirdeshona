import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { docxFiles } from "./cv/docx";
import { findTools } from "./find";
import { findLetter, GROUPS, LETTERS, WANTED } from "./letters";
import { BLANK, blanksOf, fill, framed, letterDoc, LETTERS_KEY, lettersKept, LOOK, plain, readLetters, written, type Ready } from "./letters/build";
import { coverBlank, coverParts, newCover, parseCover } from "./letters/cover";
import { coverDocx } from "./letters/cover-docx";
import { FIELDS } from "./letters/frames";
import { TASKS } from "./studios";

const all = JSON.parse(readFileSync("public/_letters/letters.json", "utf8")) as Record<string, Ready>;
const from = (o: Record<string, unknown>) => readLetters((k) => (k in o ? JSON.stringify(o[k]) : null));

describe("the ready letters", () => {
  it("has the words of every letter in the list, and no others", () => {
    expect(Object.keys(all).sort()).toEqual(LETTERS.map((l) => l.key).sort());
    expect(LETTERS.length).toBeGreaterThanOrEqual(60);
    for (const g of GROUPS) expect(LETTERS.some((l) => l.group === g), g).toBe(true);
    for (const k of WANTED) expect(findLetter(k), k).toBeDefined();
    // A letter's address must not be a task's.
    for (const t of TASKS.filter((x) => x.studio === "letters")) expect(findLetter(t.slug)).toBeUndefined();
  });
  it("asks only for known blanks, the same ones in both languages", () => {
    for (const l of LETTERS) {
      const used = (["bn", "en"] as const).map((lang) => {
        const t = framed(all[l.key][lang], l.frame, lang);
        for (const m of Object.values(t).join("\n").matchAll(/\{([^}]*)\}/g)) expect(FIELDS[m[1]], `${l.key}/${lang} {${m[1]}}`).toBeDefined();
        expect(t.body.length, l.key).toBeGreaterThan(l.key === "blank" ? 1 : 60);
        expect(Object.values(t).join(""), l.key).not.toMatch(/[~¶]/);
        const blanks = blanksOf(t);
        for (const k of Object.keys(all[l.key][lang].hints ?? {})) expect(blanks, `${l.key} hint ${k}`).toContain(k);
        return blanks;
      });
      expect(used[0], l.key).toEqual(used[1]);
    }
  });
  it("is found by what people type", () => {
    const items = LETTERS.map((l) => ({ ...l, name: `${l.bn} ${l.en}`, text: "" }));
    for (const [q, key] of [["টিসি", "tc"], ["আইডি কার্ড হারিয়ে", "id-card"], ["resign", "resignation"], ["gd mobile", "gd-lost"], ["বেতন মওকুফ", "fee-waiver"], ["podotyag", "resignation"]]) expect(findTools(q, items, 3).map((x) => x.key), q).toContain(key);
  });
});

describe("writing one", () => {
  const sick = framed(all["sick-leave"].en, "student", "en");
  it("fills the blanks and shows an empty one as dots", () => {
    expect(fill("{name} - {roll}", { name: " Rahim " })).toBe(`Rahim - ${BLANK}`);
  });
  it("leaves out what was not given in the address and at the end, not in the letter", () => {
    const t = written(sick, { head: "The Headmaster", school: "Dhaka School", name: "Rahim", class: "8", roll: "12" });
    expect(t.to).toBe("To\nThe Headmaster\nDhaka School");
    expect(t.bye).toBe("Yours obediently,\nRahim\nClass: 8\nRoll: 12");
    expect(t.body).toContain(`${BLANK} days`);
    expect(plain(t, "10 December 2026", "en").startsWith("Date: 10 December 2026\n\nTo\n")).toBe(true);
  });
  it("becomes a Word file with the name under the closing words", () => {
    const xml = docxFiles(letterDoc("sick-leave", written(sick, { name: "Rahim & Co" }), "1 May", "en", LOOK)).find((f) => f.name === "word/document.xml")!.data as string;
    expect(xml).toContain("Yours obediently,");
    expect(xml).toContain("Rahim &amp; Co");
    expect(xml).toContain("Subject: Application for sick leave");
  });
});

describe("what is kept", () => {
  it("takes over the letter of the tool before, once", () => {
    const s = from({ "nd.letter.v1": { tpl: "officeLeave", lang: "en", values: { name: "A", evil: "x", roll: 5 } } });
    expect(s.values).toEqual({ bn: {}, en: { name: "A" } });
    expect(lettersKept(s).map((x) => x.key)).toEqual(["office-leave"]);
  });
  it("reads its own, and nothing harmful from a broken one", () => {
    const s = from({ [LETTERS_KEY]: { values: { bn: { name: "ক", evil: "x" } }, look: { size: 900, font: "x" }, docs: { tc: { lang: "bn", own: { body: "খ" }, at: 5 } } }, "nd.letter.v1": { tpl: "job", values: { name: "old" } } });
    expect(s.values.bn).toEqual({ name: "ক" });
    expect(s.look).toEqual({ font: "hind", size: 135, gap: 100 });
    expect(s.docs.tc.own).toEqual({ to: "", subject: "", hello: "", body: "খ", bye: "" });
    expect(from({}).docs).toEqual({});
    expect(readLetters(() => "{oops").docs).toEqual({});
  });
});

describe("the cover page", () => {
  it("says only what was filled in", () => {
    const c = newCover("en");
    expect(coverBlank(c)).toBe(true);
    c.f = { ...c.f, name: "Rahim", roll: "12", toName: "Dr Karim", dept: "Physics", no: "2" };
    const p = coverParts(c, "Assignment");
    expect(coverBlank(c)).toBe(false);
    expect(p.kind).toBe("Assignment No. 2");
    expect(p.by.rows).toEqual([{ label: "Roll / ID", value: "12" }]);
    expect(p.to).toEqual(["Dr Karim", "Physics"]);
    expect(coverDocx(c, "Assignment")).toBeTruthy();
  });
  it("reads a broken one safely", () => {
    expect(parseCover({ design: "x", color: "red;", logo: "javascript:1", f: { name: 5 } }, "bn")).toEqual(newCover("bn"));

  });
});
